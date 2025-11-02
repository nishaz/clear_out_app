import { supabase } from './supabaseClient'; // Import from the new file

const API_BASE_URL = 'http://localhost:5000';

export const authService = {
    async login(email, password) {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }

        return await response.json();
    },

    async register(email, password, name, address) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, address }),
    });

    // for debugging T_T
    console.log('Raw response status:', response.status);
    const rawText = await response.text();
    console.log('Raw response text:', rawText);
    
    try {
        return JSON.parse(rawText);
        } catch (e) {
        throw new Error(`Invalid JSON: ${rawText}`);
        }
    },

    async getCurrentUser(token) {
        const response = await fetch(`${API_BASE_URL}/auth/user`, {
        headers: {
            'Authorization': `Bearer ${token}`,
        },
        });

        if (!response.ok) {
            throw new Error('Failed to get user');
        }

        return await response.json();
    },

    logout() {
        localStorage.removeItem('supabase_token');
        localStorage.removeItem('user');
        return supabase.auth.signOut();
    },

    async updatePassword(currentPassword, newPassword, token) {
        const response = await fetch(`${API_BASE_URL}/auth/update-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword, newPassword }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }

        return await response.json();
    },

    async resetPassword(email) {
        const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }

        return await response.json();
    },

    // Add this method to check admin access
    async checkAdminAccess() {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
            return false;
        }

        const { data: userData, error } = await supabase
            .from('users')
            .select('role')
            .eq('id', session.user.id)
            .single();

        if (error) {
            console.error('Error checking admin access:', error);
            return false;
        }

        return userData.role === 'admin';
    }
};



/*
const API_BASE_URL = 'http://localhost:5000';

export const authService = {
    async login(email, password) {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }

        return await response.json();
    },

    async register(email, password, name, address) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name, address }),
    });

    // for debugging T_T
    console.log('Raw response status:', response.status);
    const rawText = await response.text();
    console.log('Raw response text:', rawText);
    
    try {
        return JSON.parse(rawText);
        } catch (e) {
        throw new Error(`Invalid JSON: ${rawText}`);
        }
    },

    async getCurrentUser(token) {
        const response = await fetch(`${API_BASE_URL}/auth/user`, {
        headers: {
            'Authorization': `Bearer ${token}`,
        },
        });

        if (!response.ok) {
            throw new Error('Failed to get user');
        }

        return await response.json();
    },

    logout() {
        localStorage.removeItem('supabase_token');
        localStorage.removeItem('user');
    },

    async updatePassword(currentPassword, newPassword, token) {
        const response = await fetch(`${API_BASE_URL}/auth/update-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ currentPassword, newPassword }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }

        return await response.json();
    },

    async resetPassword(email) {
        const response = await fetch(`${API_BASE_URL}/auth/reset-password`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error);
        }

        return await response.json();
    },

    async checkAdminAccess() {
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
            return false;
        }

        const { data: userData, error } = await supabase
            .from('users')
            .select('role')
            .eq('id', session.user.id)
            .single();

        if (error) {
            console.error('Error checking admin access:', error);
            return false;
        }

        return userData.role === 'admin';
    }
};

*/