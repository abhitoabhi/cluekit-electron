import { supabase } from './supabase';

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'https://cluekit-backend.onrender.com';

/**
 * Fetches user credit balance.
 * Uses FastAPI backend as primary source, with direct Supabase DB fallback
 * so credits in the DB are always loaded even if backend is still starting.
 */
export async function fetchCredits(accessToken, userId = null, email = null) {
  const fetchFromBackend = async () => {
    if (!accessToken) throw new Error('No token');
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 1500);
    try {
      const res = await fetch(`${BACKEND_URL}/api/credits`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data.remaining_minutes === 'number') {
        return data;
      }
      throw new Error('Invalid credits payload');
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const fetchFromSupabase = async () => {
    if (!supabase) throw new Error('No supabase client');
    let query = supabase.from('profile').select('credits, id, email');
    if (userId) {
      query = query.eq('id', userId);
    } else if (email) {
      query = query.eq('email', email);
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('No user');
      query = query.eq('id', user.id);
    }

    const { data, error } = await query.maybeSingle();
    if (!error && data && data.credits !== undefined && data.credits !== null) {
      const minutes = Number(data.credits);
      return {
        remaining_seconds: Math.round(minutes * 60),
        remaining_minutes: minutes,
      };
    }
    throw new Error('No Supabase profile credits');
  };

  // Race backend and direct Supabase query in parallel so credits appear immediately
  try {
    return await Promise.any([fetchFromBackend(), fetchFromSupabase()]);
  } catch (err) {
    console.warn('[API] Both backend and Supabase fetchCredits failed:', err);
    return null;
  }
}

export async function checkBackendHealth() {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 45000);
    const res = await fetch(`${BACKEND_URL}/api/health`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) return false;
    const data = await res.json();
    return data.status === 'ok';
  } catch (err) {
    return false;
  }
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Summarizes company, role description, and optional resume once before
 * starting the interview so live answer prompts stay compact and fast.
 */
export async function prepareInterviewContext(accessToken, { company = '', roleDescription = '', resumeFile = null }) {
  const fallback = {
    company: company.trim(),
    role_description: roleDescription.trim(),
    resume_summary: '',
  };

  if (!accessToken) return fallback;

  try {
    let resume_text = null;
    let resume_base64 = null;
    let resume_mime_type = null;

    if (resumeFile) {
      const name = (resumeFile.name || '').toLowerCase();
      if (name.endsWith('.pdf') || resumeFile.type === 'application/pdf') {
        resume_base64 = await readFileAsDataUrl(resumeFile);
        resume_mime_type = 'application/pdf';
      } else {
        resume_text = await resumeFile.text();
      }
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);
    const res = await fetch(`${BACKEND_URL}/api/interview/prepare-context`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        company: company.trim(),
        role_description: roleDescription.trim(),
        resume_text,
        resume_base64,
        resume_mime_type,
      }),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (res.ok) {
      const data = await res.json();
      if (data?.summary) {
        return {
          company: company.trim(),
          role_description: roleDescription.trim(),
          resume_summary: data.summary,
        };
      }
    }
  } catch (err) {
    console.warn('[API] prepareInterviewContext fallback:', err.message);
  }

  return fallback;
}
