import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Form, Input, Modal, Select, Spin } from 'antd';
import {
    ApartmentOutlined,
    AuditOutlined,
    CameraOutlined,
    CaretDownOutlined,
    ClockCircleOutlined,
    ClusterOutlined,
    CustomerServiceOutlined,
    EnvironmentOutlined,
    FileSearchOutlined,
    HomeOutlined,
    KeyOutlined,
    LogoutOutlined,
    RightOutlined,
    SecurityScanOutlined,
    ToolOutlined,
    UserOutlined,
} from '@ant-design/icons';

import ibimaLogo from '../../assets/images/ibimaLogo.png';
import { changePassword, lastLoggedAt, logout, markRoleChosen, switchRole } from '../../auth/session.js';
import { useAppState } from '../../context/AppContext.jsx';
import { landingForUser } from '../../constants/nationalManager.js';
import { goToRole, loginUrl } from '../../portal.js';
import { errText } from '../../utils/format.js';

const fmt = (iso) => {
    const d = iso ? new Date(iso) : null;
    if (!d || Number.isNaN(d.getTime())) return '-';
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

/** Icon + tint of each role tile. */
const ROLE_LOOK = {
    'national-manager': { icon: ApartmentOutlined, tint: '#1450d8' },
    'regional-manager': { icon: ClusterOutlined, tint: '#7c3aed' },
    'state-manager': { icon: EnvironmentOutlined, tint: '#0891b2' },
    'claim-handler': { icon: FileSearchOutlined, tint: '#ea580c' },
    'call-center': { icon: CustomerServiceOutlined, tint: '#16a34a' },
    'internal-surveyor': { icon: CameraOutlined, tint: '#db2777' },
    'external-surveyor': { icon: CameraOutlined, tint: '#be185d' },
    investigator: { icon: SecurityScanOutlined, tint: '#dc2626' },
    tct: { icon: ToolOutlined, tint: '#475569' },
    'sr-tct': { icon: ToolOutlined, tint: '#334155' },
    audit: { icon: AuditOutlined, tint: '#ca8a04' },
};
const lookOf = (key) => ROLE_LOOK[key] ?? { icon: UserOutlined, tint: '#1450d8' };
const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'U';

/**
 * After sign-in no role opens by itself: the user lands here and picks the
 * role to work in (a tile, or PLEASE SELECT ROLE in the user menu).
 */
export default function SelectRolePage() {
    const navigate = useNavigate();
    const { message } = App.useApp();
    const { user } = useAppState();
    const [menuOpen, setMenuOpen] = useState(false);
    const [busy, setBusy] = useState(null);
    const [pwOpen, setPwOpen] = useState(false);
    const [pwBusy, setPwBusy] = useState(false);
    const [form] = Form.useForm();

    if (!user) return null;
    const roles = user.roles?.length ? user.roles : [{ roleKey: user.roleKey, roleName: user.roleName }];

    const pick = async (roleKey) => {
        if (busy) return;
        setBusy(roleKey);
        try {
            if (roleKey === user.roleKey) {
                markRoleChosen();
                goToRole(navigate, { role: user.roleKey, id: user.id }, landingForUser(user));
            } else {
                const next = await switchRole(roleKey);
                goToRole(navigate, { role: next.roleKey, id: next.id }, landingForUser(next));
            }
        } catch (err) {
            message.error(errText(err));
            setBusy(null);
        }
    };

    const signOut = () => {
        logout();
        window.location.assign(loginUrl());
    };

    const savePassword = async () => {
        const v = await form.validateFields();
        setPwBusy(true);
        try {
            await changePassword(v.currentPassword, v.newPassword);
            message.success('Password changed');
            setPwOpen(false);
            form.resetFields();
        } catch (err) {
            message.error(errText(err));
        } finally {
            setPwBusy(false);
        }
    };

    const link = 'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12.5px] font-medium hover:bg-white/10';

    return (
        <div className="flex min-h-screen flex-col" style={{ background: 'linear-gradient(180deg, #eef3fb 0%, #f8fafc 60%)' }}>
            {/* Top bar: logo, links, user menu */}
            <header className="flex h-[60px] items-center justify-between gap-2 px-3 shadow-sm sm:px-5" style={{ background: 'linear-gradient(90deg, #0f2a4a 0%, #1450d8 100%)' }}>
                <span className="flex h-[42px] shrink-0 items-center rounded-lg bg-white px-2.5">
                    <img src={ibimaLogo} alt="IBima Assist" style={{ height: 32 }} />
                </span>
                <nav className="flex items-center gap-1">
                    <a href="/" className={link} style={{ color: '#fff' }}>
                        <HomeOutlined /> <span className="hidden sm:inline">Home</span>
                    </a>
                    <a href="/contact" className={link} style={{ color: '#fff' }}>
                        <CustomerServiceOutlined /> <span className="hidden whitespace-nowrap sm:inline">Contact us</span>
                    </a>
                    <button type="button" onClick={signOut} className={link} style={{ color: '#fff' }}>
                        <LogoutOutlined /> <span className="hidden sm:inline">Logout</span>
                    </button>
                    <div className="relative ml-2">
                        <button
                            type="button"
                            onClick={() => setMenuOpen((o) => !o)}
                            className="flex h-[36px] items-center justify-between gap-2 rounded-full sm:min-w-[200px] bg-white/95 py-1 pr-3 pl-1 text-[12.5px] font-semibold text-slate-800 shadow"
                        >
                            <span className="flex items-center gap-2">
                                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1450d8] text-[11px] font-bold text-white">{initials(user.name)}</span>
                                <span className="hidden sm:inline">{user.name}</span>
                            </span>
                            <CaretDownOutlined className="text-[10px] text-slate-500" />
                        </button>
                        {menuOpen ? (
                            <div className="absolute right-0 top-[42px] z-20 w-[min(270px,90vw)] rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                                <Select
                                    className="w-full"
                                    placeholder="PLEASE SELECT ROLE"
                                    disabled={!!busy}
                                    loading={!!busy}
                                    options={roles.map((r) => ({ label: r.roleName, value: r.roleKey }))}
                                    onChange={pick}
                                />
                                <button type="button" onClick={() => setPwOpen(true)} className="mt-3 flex items-center gap-2 text-[12px] text-[#1450d8] hover:underline">
                                    <KeyOutlined /> Change Password
                                </button>
                                <p className="mb-0 mt-1.5 flex items-center gap-2 text-[11.5px] text-slate-500">
                                    <ClockCircleOutlined /> Last Logged {fmt(lastLoggedAt())}
                                </p>
                            </div>
                        ) : null}
                    </div>
                </nav>
            </header>

            {/* Role picker */}
            <main className="flex flex-1 items-start justify-center px-4 py-10">
                <section className="w-full max-w-[880px] rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_10px_30px_rgba(15,42,74,0.08)]">
                    <div className="mb-6 flex items-center gap-4">
                        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#e8efff] text-[18px] font-bold text-[#1450d8]">{initials(user.name)}</span>
                        <div className="min-w-0">
                            <h1 className="mb-0.5 text-[20px] font-bold text-slate-900">Welcome, {user.name}</h1>
                            <p className="mb-0 text-[13px] text-slate-500">
                                Select the role you want to work in{user.organization ? ` · ${user.organization}` : ''}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {roles.map((r) => {
                            const { icon: Icon, tint } = lookOf(r.roleKey);
                            const loading = busy === r.roleKey;
                            return (
                                <button
                                    key={r.roleKey}
                                    type="button"
                                    disabled={!!busy}
                                    onClick={() => pick(r.roleKey)}
                                    className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#1450d8] hover:shadow-md disabled:cursor-wait disabled:opacity-60"
                                >
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[19px]" style={{ background: `${tint}14`, color: tint }}>
                                        {loading ? <Spin size="small" /> : <Icon />}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate text-[14px] font-semibold text-slate-900">{r.roleName}</span>
                                        <span className="block text-[11.5px] text-slate-500">Open the {r.roleName} panel</span>
                                    </span>
                                    <RightOutlined className="text-[12px] text-slate-300 transition group-hover:text-[#1450d8]" />
                                </button>
                            );
                        })}
                    </div>

                    <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[12px] text-slate-500">
                        <span className="flex items-center gap-2">
                            <ClockCircleOutlined /> Last Logged {fmt(lastLoggedAt())}
                        </span>
                        <button type="button" onClick={() => setPwOpen(true)} className="flex items-center gap-2 text-[#1450d8] hover:underline">
                            <KeyOutlined /> Change Password
                        </button>
                    </div>
                </section>
            </main>

            <Modal title="Change Password" open={pwOpen} onCancel={() => setPwOpen(false)} onOk={savePassword} okText="Save" confirmLoading={pwBusy} destroyOnHidden>
                <Form form={form} layout="vertical" requiredMark={false}>
                    <Form.Item name="currentPassword" label="Current Password" rules={[{ required: true, message: 'Enter your current password' }]}>
                        <Input.Password placeholder="Enter Current Password" />
                    </Form.Item>
                    <Form.Item name="newPassword" label="New Password" rules={[{ required: true, min: 8, message: 'At least 8 characters' }]}>
                        <Input.Password placeholder="Enter New Password" />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}
