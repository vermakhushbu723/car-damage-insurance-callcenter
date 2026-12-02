import { useCallback, useEffect, useState } from 'react';
import { App, DatePicker, InputNumber } from 'antd';
import { DownloadOutlined, ReloadOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

import Pager from '../../components/common/Pager.jsx';
import {
    Card,
    FieldLabel,
    KpiCard,
    NmButton,
    NmDrawer,
    NmInput,
    NmSelect,
    NmTable,
    NmTitle,
    OnOff,
    StatusPill,
    Tabs,
} from '../../components/national/NmUi.jsx';
import { RULE_DESIGN } from '../../data/nationalManagerData.js';
import { api, download } from '../../api/client.js';
import ROUTES from '../../constants/routes.js';
import { useAppState } from '../../context/AppContext.jsx';
import { errText, fmtDateTime } from '../../utils/format.js';

// National Manager > Fraud Triggers. Routing, rules and triggers are the
// Admin portal's (its claim pipeline raises the triggers); this page reads and
// edits them through /nm/fraud on the call center backend.

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STAGES = ['Intimation', 'Claim Details', 'AI ILA', 'Handler ILA', 'FLA', 'Recommendation', 'Payment Approval'];
const CHECKS = [
    { value: 'amount', label: 'Claim amount above threshold' },
    { value: 'priorClaims', label: 'Prior claims on vehicle (90 days)' },
    { value: 'duplicate', label: 'Duplicate document' },
    { value: 'mismatch', label: 'AI damage differs from declared loss' },
    { value: 'custom', label: 'Other (amount above threshold)' },
];
const NEEDS_THRESHOLD = ['amount', 'priorClaims', 'custom'];
const SEVERITY_TONE = { Critical: 'red', High: 'red', Medium: 'amber', Low: 'green' };

function useOpenClaimById() {
    const navigate = useNavigate();
    const { selectClaim } = useAppState();
    return (id) => {
        if (!id) return;
        selectClaim(id);
        navigate(ROUTES.claimDetails);
    };
}

const ClaimLink = ({ row, open }) =>
    row.claimId ? (
        <button type="button" className="cursor-pointer border-0 bg-transparent p-0 font-bold text-[#0b4fc9] hover:underline" onClick={() => open(row.claimId)}>
            {row.claim}
        </button>
    ) : (
        <b>{row.claim}</b>
    );

// ---------------------------------------------------------------- Fraud Routing

function RoutingTab({ data, reload }) {
    const { message } = App.useApp();
    const openClaim = useOpenClaimById();
    const [editing, setEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [matrix, setMatrix] = useState(data.routing.matrix);
    const [guards, setGuards] = useState(data.routing.safeguards);

    useEffect(() => {
        if (editing) return;
        setMatrix(data.routing.matrix);
        setGuards(data.routing.safeguards);
    }, [data, editing]);

    const setRow = (id, patch) => setMatrix((m) => m.map((r) => (r.id === id ? { ...r, ...patch } : r)));

    const save = async () => {
        setSaving(true);
        try {
            await api.put('/nm/fraud/routing', { matrix, safeguards: guards });
            message.success('Fraud routing saved');
            setEditing(false);
            await reload();
        } catch (err) {
            message.error(errText(err));
        } finally {
            setSaving(false);
        }
    };
    const cancel = () => {
        setEditing(false);
        setMatrix(data.routing.matrix);
        setGuards(data.routing.safeguards);
    };

    const k = data.kpis;
    const kpis = [
        { title: 'Active Trigger', value: k.activeTriggers, tone: 'blue' },
        { title: 'Auto Router', value: k.autoRouted, tone: 'green' },
        { title: 'Critical Open', value: k.criticalOpen, tone: 'amber' },
        { title: 'Audit Queue', value: k.auditQueue, tone: 'red' },
        { title: 'Auto Cleared', value: k.autoCleared, tone: 'purple' },
    ];
    const cell = (r, key, width = 'w-full') =>
        editing ? <NmInput className={`${width} py-1.5`} value={r[key] ?? ''} onChange={(e) => setRow(r.id, { [key]: e.target.value })} aria-label={`${r.severity} ${key}`} /> : r[key];

    return (
        <>
            <div className="mb-3 flex justify-end gap-2">
                {editing ? (
                    <NmButton variant="soft" className="w-24" onClick={cancel} disabled={saving}>
                        Cancel
                    </NmButton>
                ) : (
                    <NmButton className="w-24" onClick={() => setEditing(true)}>
                        Edit
                    </NmButton>
                )}
                <NmButton className="w-24" onClick={save} disabled={!editing || saving}>
                    {saving ? 'Saving…' : 'Save'}
                </NmButton>
            </div>
            <div className="mb-3 grid grid-cols-2 gap-2 xl:grid-cols-5">
                {kpis.map((x) => (
                    <KpiCard key={x.title} {...x} footer={<span className="text-[11.5px] font-medium text-[#0b4fc9]">View/Configuration</span>} />
                ))}
            </div>
            <Card title="Routing Matrix" className="overflow-hidden">
                <NmTable
                    rows={matrix}
                    columns={[
                        { key: 'severity', title: 'Severity' },
                        { key: 'score', title: 'Score', render: (r) => cell(r, 'score', 'w-24') },
                        { key: 'action', title: 'Action', render: (r) => cell(r, 'action') },
                        { key: 'recipient', title: 'Recipient', render: (r) => cell(r, 'recipient') },
                        {
                            key: 'hold',
                            title: 'Hold',
                            render: (r) => (editing ? <NmSelect className="w-20" value={r.hold} onChange={(v) => setRow(r.id, { hold: v })} options={['Yes', 'No']} /> : r.hold),
                        },
                        {
                            key: 'active',
                            title: 'Active',
                            render: (r) => <OnOff label={`${r.severity} active`} checked={r.active} disabled={!editing} onChange={(v) => setRow(r.id, { active: v })} />,
                        },
                    ]}
                />
            </Card>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <Card title="Open Trigger Queue" className="bg-[#f4f4f6] pb-3">
                    <ul className="m-0 list-none px-4 p-0">
                        {data.openQueue.length ? (
                            data.openQueue.map((t) => (
                                <li key={t.id} className="flex items-center justify-between gap-3 border-b border-slate-300 py-1.5 text-[12px]">
                                    <span>
                                        <ClaimLink row={t} open={openClaim} /> &nbsp; {t.trigger}
                                    </span>
                                    <StatusPill value={t.route || '—'} tone={SEVERITY_TONE[t.severity] ?? 'blue'} className="min-w-0 text-[11.5px]" />
                                </li>
                            ))
                        ) : (
                            <li className="py-3 text-[12px] text-slate-500">No open fraud triggers.</li>
                        )}
                    </ul>
                </Card>
                <Card title="Safeguards" className="bg-[#f4f4f6] pb-3">
                    <ul className="m-0 list-none px-4 p-0">
                        {guards.map((s) => (
                            <li key={s.id} className="flex items-center justify-between gap-3 border-b border-slate-300 py-2 text-[12px]">
                                {s.label}
                                <OnOff label={s.label} checked={s.on} disabled={!editing} onChange={(v) => setGuards((g) => g.map((x) => (x.id === s.id ? { ...x, on: v } : x)))} />
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
            {!editing ? <p className="mt-2 mb-0 text-right text-[11.5px] text-slate-500">Click Edit to change the routing matrix or the safeguards.</p> : null}
        </>
    );
}

// ---------------------------------------------------------------- Fraud Trigger Rules

const EMPTY_RULE = { rule: '', stage: 'Intimation', severity: 'Medium', score: 20, condition: '', action: '', key: 'amount', threshold: 50000, active: true };

function RuleDrawer({ rule, onClose, onSaved }) {
    const { message, modal } = App.useApp();
    const [form, setForm] = useState(() => (rule.id ? { ...rule, key: rule.key || 'custom' } : EMPTY_RULE));
    const [busy, setBusy] = useState(false);
    const set = (patch) => setForm((f) => ({ ...f, ...patch }));

    const save = async () => {
        if (!form.rule.trim() || !form.condition.trim() || !form.action.trim()) {
            message.error('Rule, condition and action are required.');
            return;
        }
        const body = {
            rule: form.rule,
            stage: form.stage,
            severity: form.severity,
            score: Number(form.score) || 0,
            condition: form.condition,
            action: form.action,
            key: form.key === 'custom' ? null : form.key,
            threshold: NEEDS_THRESHOLD.includes(form.key) && form.threshold !== null && form.threshold !== '' ? Number(form.threshold) : null,
            active: form.active,
        };
        setBusy(true);
        try {
            if (rule.id) await api.patch(`/nm/fraud/rules/${rule.id}`, body);
            else await api.post('/nm/fraud/rules', body);
            message.success('Saved as draft — click Publish Rules to apply');
            onSaved();
        } catch (err) {
            message.error(errText(err));
        } finally {
            setBusy(false);
        }
    };
    const remove = () =>
        modal.confirm({
            title: `Delete "${rule.rule}"?`,
            content: 'The rule stops raising new triggers. Triggers it already raised stay in the history.',
            okText: 'Delete',
            okButtonProps: { danger: true },
            onOk: async () => {
                try {
                    await api.del(`/nm/fraud/rules/${rule.id}`);
                    message.success('Rule deleted');
                    onSaved();
                } catch (err) {
                    message.error(errText(err));
                }
            },
        });

    return (
        <NmDrawer
            open
            onClose={onClose}
            title={rule.id ? 'Edit Trigger' : 'Create Trigger'}
            subtitle="Changes are saved as a draft and apply to new claims after Publish Rules."
            footer={
                <div className="flex justify-between gap-2">
                    {rule.id ? (
                        <NmButton variant="soft" onClick={remove} disabled={busy}>
                            Delete
                        </NmButton>
                    ) : (
                        <span />
                    )}
                    <div className="flex gap-2">
                        <NmButton variant="soft" onClick={onClose} disabled={busy}>
                            Cancel
                        </NmButton>
                        <NmButton onClick={save} disabled={busy}>
                            {busy ? 'Saving…' : 'Save Draft'}
                        </NmButton>
                    </div>
                </div>
            }
        >
            <div className="grid gap-3">
                <FieldLabel label="Rule" required>
                    <NmInput value={form.rule} maxLength={100} onChange={(e) => set({ rule: e.target.value })} placeholder="e.g. Multiple Claims Same Vehicle" />
                </FieldLabel>
                <div className="grid gap-3 sm:grid-cols-2">
                    <FieldLabel label="Stage" required>
                        <NmSelect value={form.stage} onChange={(v) => set({ stage: v })} options={STAGES} />
                    </FieldLabel>
                    <FieldLabel label="Severity" required>
                        <NmSelect value={form.severity} onChange={(v) => set({ severity: v })} options={SEVERITIES} />
                    </FieldLabel>
                    <FieldLabel label="Score (1-100)" required>
                        <InputNumber className="w-full" min={1} max={100} value={form.score} onChange={(v) => set({ score: v })} />
                    </FieldLabel>
                    <FieldLabel label="Active">
                        <OnOff label="Rule active" checked={form.active} onChange={(v) => set({ active: v })} />
                    </FieldLabel>
                </div>
                <FieldLabel label="Condition" required>
                    <NmInput value={form.condition} maxLength={200} onChange={(e) => set({ condition: e.target.value })} placeholder="e.g. Three claims in 90 days" />
                </FieldLabel>
                <FieldLabel label="Action" required>
                    <NmInput value={form.action} maxLength={100} onChange={(e) => set({ action: e.target.value })} placeholder="e.g. Route to audit" />
                </FieldLabel>
                <div className="grid gap-3 sm:grid-cols-2">
                    <FieldLabel label="Check">
                        <NmSelect value={form.key} onChange={(v) => set({ key: v })} options={CHECKS} />
                    </FieldLabel>
                    {NEEDS_THRESHOLD.includes(form.key) ? (
                        <FieldLabel label={form.key === 'priorClaims' ? 'Prior claims (at least)' : 'Amount above (₹)'}>
                            <InputNumber className="w-full" min={0} value={form.threshold} onChange={(v) => set({ threshold: v })} />
                        </FieldLabel>
                    ) : null}
                </div>
            </div>
        </NmDrawer>
    );
}

function Simulator({ message }) {
    const [sim, setSim] = useState({ amount: 75000, priorClaims: 3, documents: 'Duplicate' });
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const run = async () => {
        setBusy(true);
        try {
            setResult(await api.post('/nm/fraud/simulate', { amount: Number(sim.amount) || 0, priorClaims: Number(sim.priorClaims) || 0, documents: sim.documents }));
        } catch (err) {
            message.error(errText(err));
        } finally {
            setBusy(false);
        }
    };
    return (
        <Card title="Rules Simulator" className="pb-4">
            <div className="grid gap-3 px-4 sm:grid-cols-3">
                <FieldLabel label="Claim Amount">
                    <InputNumber className="w-full" min={0} value={sim.amount} onChange={(v) => setSim((s) => ({ ...s, amount: v }))} />
                </FieldLabel>
                <FieldLabel label="Prior Claims">
                    <InputNumber className="w-full" min={0} precision={0} value={sim.priorClaims} onChange={(v) => setSim((s) => ({ ...s, priorClaims: v }))} />
                </FieldLabel>
                <FieldLabel label="Documents">
                    <NmSelect value={sim.documents} onChange={(v) => setSim((s) => ({ ...s, documents: v }))} options={['Original', 'Duplicate', 'Mismatch']} />
                </FieldLabel>
            </div>
            <div className="px-4 pt-4">
                <NmButton onClick={run} disabled={busy}>
                    {busy ? 'Running…' : 'Run Simulation'}
                </NmButton>
            </div>
            {result ? (
                <div className="mx-4 mt-3 rounded-md border border-slate-200 bg-[#f1f3f6] p-3 text-[12px] text-slate-700">
                    {result.hits.length ? (
                        <>
                            <p className="m-0 mb-2 font-semibold text-slate-900">
                                {result.hits.length} rule(s) fire · total score {result.score}
                                {result.severity ? (
                                    <>
                                        {' '}
                                        · <StatusPill value={result.severity} tone={SEVERITY_TONE[result.severity]} className="min-w-0 py-0.5" />
                                    </>
                                ) : null}
                            </p>
                            <ul className="m-0 mb-2 list-disc pl-5">
                                {result.hits.map((h) => (
                                    <li key={h.id}>
                                        {h.rule} ({h.score}){h.draft ? ' — draft' : ''}
                                    </li>
                                ))}
                            </ul>
                            <p className="m-0">
                                Routes to: <b>{result.action}</b>
                                {result.recipient ? ` → ${result.recipient}` : ''} · Hold: <b>{result.hold}</b>
                            </p>
                        </>
                    ) : (
                        <p className="m-0">No rule fires for this claim — it is not routed for fraud review.</p>
                    )}
                </div>
            ) : null}
        </Card>
    );
}

function RulesTab({ data, reload }) {
    const { message } = App.useApp();
    const [editing, setEditing] = useState(null);
    const [busy, setBusy] = useState(false);

    const toggle = async (r, active) => {
        try {
            await api.patch(`/nm/fraud/rules/${r.id}`, { active });
            message.success(`${r.rule} ${active ? 'switched on' : 'switched off'} (draft — Publish Rules to apply)`);
            await reload();
        } catch (err) {
            message.error(errText(err));
        }
    };
    const publish = async () => {
        if (!data.drafts) {
            message.info('No draft changes to publish.');
            return;
        }
        setBusy(true);
        try {
            const r = await api.post('/nm/fraud/rules/publish');
            message.success(`${r.published} rule(s) published`);
            await reload();
        } catch (err) {
            message.error(errText(err));
        } finally {
            setBusy(false);
        }
    };

    return (
        <>
            <div className="mb-3 flex justify-end gap-2">
                <NmButton onClick={() => setEditing({})}>+ Create Trigger</NmButton>
                <NmButton onClick={publish} disabled={busy}>
                    Publish Rules{data.drafts ? ` (${data.drafts})` : ''}
                </NmButton>
            </div>
            <Card title="Fraud Trigger Rule" className="overflow-hidden">
                <NmTable
                    rows={data.rules}
                    minWidth={960}
                    empty="No fraud trigger rules yet"
                    columns={[
                        {
                            key: 'rule',
                            title: 'Rule',
                            render: (r) => (
                                <>
                                    {r.rule}
                                    {r.pending ? <StatusPill value="Draft" tone="amber" className="ml-1.5 min-w-0 px-1.5 py-0 text-[10.5px]" /> : null}
                                </>
                            ),
                        },
                        { key: 'stage', title: 'Stage' },
                        { key: 'severity', title: 'Severity', render: (r) => <StatusPill value={r.severity} /> },
                        { key: 'score', title: 'Score' },
                        { key: 'condition', title: 'Condition' },
                        { key: 'action', title: 'Action' },
                        { key: 'active', title: 'Active', render: (r) => <OnOff label={`${r.rule} active`} checked={!!r.active} onChange={(v) => toggle(r, v)} /> },
                        {
                            key: 'edit',
                            title: '',
                            render: (r) => (
                                <NmButton variant="soft" onClick={() => setEditing(r)}>
                                    Edit
                                </NmButton>
                            ),
                        },
                    ]}
                />
            </Card>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <Simulator message={message} />
                <Card title="Rule Design" className="pb-4">
                    <ul className="m-0 list-none space-y-2 px-4 p-0">
                        {RULE_DESIGN.map((r) => (
                            <li key={r} className="rounded-md border border-slate-200 bg-[#f1f3f6] px-3 py-2.5 text-[11.5px] text-slate-600">
                                {r}
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
            {editing ? (
                <RuleDrawer
                    rule={editing}
                    onClose={() => setEditing(null)}
                    onSaved={async () => {
                        setEditing(null);
                        await reload();
                    }}
                />
            ) : null}
        </>
    );
}

// ---------------------------------------------------------------- Trigger History

function HistoryTab({ reload: reloadAll }) {
    const { message } = App.useApp();
    const openClaim = useOpenClaimById();
    const [status, setStatus] = useState('All');
    const [from, setFrom] = useState(null);
    const [to, setTo] = useState(null);
    const [page, setPage] = useState(1);
    const [hist, setHist] = useState(null);

    const query = useCallback(() => {
        const q = new URLSearchParams();
        if (status !== 'All') q.set('status', status);
        if (from) q.set('from', from.format('YYYY-MM-DD'));
        if (to) q.set('to', to.format('YYYY-MM-DD'));
        return q;
    }, [status, from, to]);

    const load = useCallback(async () => {
        const q = query();
        q.set('page', page);
        q.set('pageSize', 10);
        try {
            setHist(await api.get(`/nm/fraud/history?${q}`));
        } catch (err) {
            message.error(errText(err));
        }
    }, [query, page, message]);

    useEffect(() => {
        load();
    }, [load]);

    const setTriggerStatus = async (row, value) => {
        try {
            await api.patch(`/nm/fraud/triggers/${encodeURIComponent(row.id)}`, { status: value });
            message.success(`${row.claim}: ${value}`);
            await Promise.all([load(), reloadAll()]);
        } catch (err) {
            message.error(errText(err));
        }
    };
    const exportCsv = async () => {
        try {
            await download(`/nm/fraud/history/export.csv?${query()}`, 'trigger-history.csv');
        } catch (err) {
            message.error(errText(err));
        }
    };
    const filter = (fn) => (v) => {
        fn(v);
        setPage(1);
    };

    return (
        <>
            <div className="mb-3 flex justify-end">
                <NmButton onClick={exportCsv}>
                    Export <DownloadOutlined />
                </NmButton>
            </div>
            <div className="mb-3 grid gap-3 rounded-lg border border-slate-200 bg-[#f4f4f6] p-3 md:grid-cols-3">
                <FieldLabel label="From">
                    <DatePicker className="w-full" format="DD-MM-YYYY" placeholder="Select From Date" value={from} onChange={filter(setFrom)} />
                </FieldLabel>
                <FieldLabel label="To">
                    <DatePicker className="w-full" format="DD-MM-YYYY" placeholder="Select To Date" value={to} onChange={filter(setTo)} />
                </FieldLabel>
                <FieldLabel label="Status">
                    <NmSelect value={status} onChange={filter(setStatus)} options={['All', ...(hist?.statuses ?? ['Open', 'Under review', 'Escalated', 'Cleared'])]} />
                </FieldLabel>
            </div>
            <Card title="Trigger" className="overflow-hidden">
                <NmTable
                    rows={hist?.rows ?? []}
                    empty={hist ? 'No triggers for these filters' : 'Loading…'}
                    columns={[
                        { key: 'at', title: 'Date/Time', render: (r) => <span className="whitespace-nowrap">{fmtDateTime(r.at)}</span> },
                        { key: 'claim', title: 'Claim', render: (r) => <ClaimLink row={r} open={openClaim} /> },
                        { key: 'trigger', title: 'Trigger' },
                        { key: 'score', title: 'Score' },
                        { key: 'route', title: 'Route' },
                        { key: 'reviewer', title: 'Reviewer' },
                        {
                            key: 'status',
                            title: 'Status',
                            render: (r) => <NmSelect className="min-w-[130px]" value={r.status} onChange={(v) => v !== r.status && setTriggerStatus(r, v)} options={hist.statuses} />,
                        },
                    ]}
                />
                {hist && hist.totalPages > 1 ? (
                    <div className="px-4 py-3">
                        <Pager current={hist.page} total={hist.totalPages} onChange={setPage} />
                    </div>
                ) : null}
            </Card>
        </>
    );
}

const FRAUD_TABS = [
    { key: 'routing', label: 'Fraud Routing', Tab: RoutingTab },
    { key: 'rules', label: 'Fraud Trigger Rules', Tab: RulesTab },
    { key: 'history', label: 'Trigger History', Tab: HistoryTab },
];

/** Fraud Triggers: the three Figma frames as tabs of the single rail entry. */
export function NmFraudPage() {
    const { message } = App.useApp();
    const [tab, setTab] = useState(FRAUD_TABS[0].key);
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const { Tab } = FRAUD_TABS.find((t) => t.key === tab);

    const reload = useCallback(async () => {
        try {
            setData(await api.get('/nm/fraud'));
            setError(null);
        } catch (err) {
            setError(errText(err));
            message.error(errText(err));
        }
    }, [message]);

    useEffect(() => {
        reload();
    }, [reload]);

    return (
        <div>
            <NmTitle title="Fraud Triggers">
                <NmButton variant="soft" onClick={reload} aria-label="Refresh">
                    <ReloadOutlined /> Refresh
                </NmButton>
            </NmTitle>
            <Tabs tabs={FRAUD_TABS} active={tab} onChange={setTab} />
            {data ? (
                <Tab data={data} reload={reload} />
            ) : (
                <p className="py-10 text-center text-[13px] text-slate-500">{error ?? 'Loading fraud triggers…'}</p>
            )}
        </div>
    );
}

export default NmFraudPage;
