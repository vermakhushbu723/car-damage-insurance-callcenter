import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { App, Form, Input, Modal, Select } from 'antd';
import { CaretDownOutlined, CustomerServiceOutlined, HomeOutlined, LogoutOutlined, MenuOutlined, ReloadOutlined, UserOutlined } from '@ant-design/icons';

import ibimaLogo from '../../assets/images/ibimaLogo.png';
import { changePassword, lastLoggedAt, logout, markRoleChosen, switchRole } from '../../auth/session.js';
import { useAppState } from '../../context/AppContext.jsx';
import { landingForUser } from '../../constants/nationalManager.js';
import { goToRole, loginUrl } from '../../portal.js';
import { errText } from '../../utils/format.js';

const NAVY = '#1f3b57';
const TEAL = '#3c8dbc';

const fmt = (iso) => {
    const d = iso ? new Date(iso) : null;
    if (!d || Number.isNaN(d.getTime())) return '-';
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
};

/**
 * After sign-in no role opens by itself: the user lands here and picks the
 * role to work in (user menu, top right), as on the insurer portals.
 */
export default function SelectRolePage() {
    const navigate = useNavigate();
    const { message } = App.useApp();
    const { user } = useAppState();
    const [menuOpen, setMenuOpen] = useState(true);
    const [busy, setBusy] = useState(false);
    const [pwOpen, setPwOpen] = useState(false);
    const [pwBusy, setPwBusy] = useState(false);
    const [form] = Form.useForm();

    if (!user) return null;
    const roles = user.roles?.length ? user.roles : [{ roleKey: user.roleKey, roleName: user.roleName }];

    const pick = async (roleKey) => {
        setBusy(true);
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
            setBusy(false);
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

    const link = 'flex items-center gap-1.5 text-[12px] text-white/90 hover:text-white';

    return (
        <div className="flex min-h-screen flex-col bg-[#ecf0f5]">
            {/* Top bar */}
            <header className="flex h-[38px] items-center justify-between px-4" style={{ background: NAVY }}>
                <MenuOutlined className="text-[16px] text-white/80" />
                <nav className="flex items-center gap-3">
                    <a href="/" className={link} style={{ color: '#fff' }}>
                        <HomeOutlined /> Home
                    </a>
                    <span className="text-white/40">|</span>
                    <a href="/contact" className={link} style={{ color: '#fff' }}>
                        <CustomerServiceOutlined /> Contact us
                    </a>
                    <span className="text-white/40">|</span>
                    <button type="button" onClick={signOut} className={link} style={{ color: '#fff' }}>
                        <LogoutOutlined /> Logout
                    </button>
                    {/* User menu: role select, change password, last logged */}
                    <div className="relative ml-3">
                        <button
                            type="button"
                            onClick={() => setMenuOpen((o) => !o)}
                            className="flex h-[26px] min-w-[190px] items-center justify-between gap-2 rounded bg-white px-2 text-[12px] font-semibold text-slate-800"
                        >
                            <span className="flex items-center gap-1.5">
                                <UserOutlined className="text-emerald-600" /> {user.name}
                            </span>
                            <CaretDownOutlined className="text-[10px] text-slate-500" />
                        </button>
                        {menuOpen ? (
                            <div className="absolute right-0 top-[30px] z-20 w-[260px] rounded border border-slate-200 bg-white p-2 shadow-lg">
                                <Select
                                    autoFocus
                                    defaultOpen
                                    className="w-full"
                                    size="small"
                                    placeholder="PLEASE SELECT ROLE"
                                    disabled={busy}
                                    loading={busy}
                                    options={roles.map((r) => ({ label: r.roleName, value: r.roleKey }))}
                                    onChange={pick}
                                />
                                <button type="button" onClick={() => setPwOpen(true)} className="mt-2 flex items-center gap-1.5 px-1 text-[11.5px] text-[#1450d8] hover:underline">
                                    <ReloadOutlined /> Change Password
                                </button>
                                <p className="mb-0 mt-1 px-1 text-[11px] text-slate-500">Last Logged {fmt(lastLoggedAt())}</p>
                            </div>
                        ) : null}
                    </div>
                </nav>
            </header>

            {/* Logo row */}
            <div className="flex h-[52px] items-center bg-white px-4">
                <img src={ibimaLogo} alt="IBima Assist" style={{ height: 40 }} />
            </div>

            {/* Breadcrumb */}
            <div className="flex h-[30px] items-center gap-1.5 px-4 text-[12px] font-semibold text-white" style={{ background: TEAL }}>
                <HomeOutlined /> Home
            </div>

            {/* Body */}
            <main className="m-3 flex flex-1 flex-col items-center justify-center rounded border-2 bg-white" style={{ borderColor: TEAL }}>
                <img src={ibimaLogo} alt="" aria-hidden="true" style={{ height: 120, opacity: 0.35 }} />
                <p className="mt-4 mb-0 text-[13px] font-semibold text-slate-600">Please select a role to continue</p>
                <p className="mb-0 text-[11.5px] text-slate-400">User menu (top right) → PLEASE SELECT ROLE</p>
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
