import type { NextApiRequest, NextApiResponse } from 'next';
import { supabaseAdmin } from '../../../lib/supabase';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { username, email } = req.query as { username?: string; email?: string };

    const result: { usernameAvailable?: boolean; emailAvailable?: boolean } = {};

    if (username && typeof username === 'string') {
      const { data, error } = await supabaseAdmin
        .from('User')
        .select('id')
        .eq('username', username)
        .single();

      if (error && error.code !== 'PGRST116') {
        return res.status(500).json({ error: 'Database error during username check' });
      }
      result.usernameAvailable = !data;
    }

    if (email && typeof email === 'string') {
      const { data, error } = await supabaseAdmin
        .from('User')
        .select('id')
        .eq('email', email)
        .single();

      if (error && error.code !== 'PGRST116') {
        return res.status(500).json({ error: 'Database error during email check' });
      }
      result.emailAvailable = !data;
    }

    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json(result);
  } catch (err) {
    console.error('Availability check error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
}