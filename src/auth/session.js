import { api } from '../api/client.js';

// Signed-in user of the call-center portal: the token from callcenter-service
// plus the user (name, role, permissions from Admin > Roles & Permissions).
// Accounts are created in the Admin portal (Create Users).

const SESSION_KEY = 'ibima_callcenter_session_v1';
const listeners = new Set();

function read() {
    try {
        const s = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
        return s?.token && s.expiresAt > Date.now() ? s : null;
    } catch {
        return null;
    }
}

function write(s) {
    try {
        if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
        else localStorage.removeItem(SESSION_KEY);
    } catch {
        /* storage blocked -- session lasts for this page load only */
    }
    listeners.forEach((fn) => fn(s?.user ?? null));
}

export const getToken = () => read()?.token ?? null;

// After sign-in no role opens by itself: the user picks one on /select-role.
export const isRoleChosen = () => !!read()?.roleChosen;
export function markRoleChosen() {
    const s = read();
    if (s) write({ ...s, roleChosen: true });
}

/** "Last Logged" on the role page: this user's previous sign-in (else this one). */
const LAST_KEY = (id) => `ibima_callcenter_last_login_${id}`;
function noteSignIn(user) {
    try {
        const prev = localStorage.getItem(LAST_KEY(user.id));
        localStorage.setItem(LAST_KEY(user.id), new Date().toISOString());
        return prev;
    } catch {
        return null;
    }
}
export const lastLoggedAt = () => read()?.previousLogin || read()?.signedInAt || null;
export const getUser = () => read()?.user ?? null;
export const clearSession = () => write(null);

export function onSessionChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

/** Signs in with User ID or email; throws ApiError with the server's reason. */
export async function login(identifier, password) {
    const data = await api.post('/auth/login', { identifier: identifier.trim(), password }, { auth: false });
    // No role is opened yet: the user picks it on /select-role.
    write({ token: data.token, user: data.user, expiresAt: Date.now() + data.expiresIn * 1000, roleChosen: false, signedInAt: new Date().toISOString(), previousLogin: noteSignIn(data.user) });
    return data.user;
}

/**
 * The website's common login: POST /auth/sign-in finds which portal the account
 * belongs to. Claim portal users get this portal's session (null = finish here:
 * new password, role). Super Admin / Admin get their console's session, stored
 * under the key and in the shape their src/auth/session.js reads (keep in sync),
 * and the URL to open.
 */
export async function signIn(identifier, password) {
    const data = await api.post('/auth/sign-in', { identifier: identifier.trim(), password }, { auth: false });
    const expiresAt = Date.now() + data.expiresIn * 1000;
    if (data.portal === 'claim') {
        write({ token: data.token, user: data.user, expiresAt, roleChosen: false, signedInAt: new Date().toISOString(), previousLogin: noteSignIn(data.user) });
        return null;
    }
    const id = encodeURIComponent(data.admin.id);
    if (data.portal === 'superadmin') {
        localStorage.setItem('superadmin_session_v2', JSON.stringify({ token: data.token, admin: data.admin, permissions: data.permissions, expiresAt }));
        return `/super-admin/superadmin/${id}/`;
    }
    localStorage.setItem('ibima_admin_session_v2', JSON.stringify({ token: data.token, admin: data.admin, expiresAt }));
    return `/admin/admin/${id}/`;
}

/** Works in another of the user's roles: new session, menu + permissions follow. */
export async function switchRole(roleKey) {
    const data = await api.post('/auth/switch-role', { roleKey });
    const s = read();
    write({ token: data.token, user: data.user, expiresAt: Date.now() + data.expiresIn * 1000, roleChosen: true, signedInAt: s?.signedInAt, previousLogin: s?.previousLogin });
    return data.user;
}

/** Re-reads the user (role / permissions may have changed in the Admin portal). */
export async function refreshUser() {
    const s = read();
    if (!s) return null;
    const { user } = await api.get('/auth/me');
    write({ ...s, user });
    return user;
}

export async function changePassword(currentPassword, newPassword) {
    await api.post('/auth/change-password', { currentPassword, newPassword });
    const s = read();
    if (s) write({ ...s, user: { ...s.user, mustChangePassword: false } });
}

export function logout() {
    if (getToken()) api.post('/auth/logout').catch(() => {});
    clearSession();
}

/** Role allows `action` (view | edit | create | approve | download) on `module`? */
export const can = (user, module, action = 'view') => !module || !!user?.permissions?.[module]?.[action];
