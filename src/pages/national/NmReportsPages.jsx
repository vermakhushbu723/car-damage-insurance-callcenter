import { useState } from 'react';
import { App, DatePicker } from 'antd';

import Pager from '../../components/common/Pager.jsx';
import {
    BarRow,
    Card,
    DonutCard,
    DrawerSection,
    FieldLabel,
    KpiCard,
    NmButton,
    NmDrawer,
    NmInput,
    NmSelect,
    NmTable,
    NmTitle,
    StatusPill,
} from '../../components/national/NmUi.jsx';
import {
    AUDIT_BY_MODULE,
    AUDIT_KPIS,
    AUDIT_ROWS,
    SECURITY_SUMMARY,
    TAT_BREACH_CHART,
    TAT_ROWS,
} from '../../data/nationalManagerData.js';

/** TAT Monitor: Figma has the rail entry but no frame, so this reuses the TAT Breach chart. */
export function NmTatMonitorPage() {
    return (
        <div>
            <NmTitle title="TAT Monitor" sample />
            <div className="grid gap-3 xl:grid-cols-[1fr_2fr]">
                <DonutCard title="TAT Breach Summary" data={TAT_BREACH_CHART} />
                <Card title="Stage Wise TAT" className="overflow-hidden">
                    <NmTable
                        blue
                        rowKey="stage"
                        rows={TAT_ROWS}
                        minWidth={520}
                        columns={[
                            { key: 'stage', title: 'Stage' },
                            { key: 'target', title: 'Target' },
                            { key: 'onTrack', title: 'On Track' },
                            { key: 'breached', title: 'Breached', render: (r) => <StatusPill value={r.breached} tone="red" /> },
                        ]}
                    />
                </Card>
            </div>
        </div>
    );
}

const MAX_AUDIT = Math.max(...AUDIT_BY_MODULE.map((m) => m.value));

/** Audit Logs with the event panel (Figma frames 2002:32138, 2002:37336). */
export function NmAuditPage() {
    const { message } = App.useApp();
    const [query, setQuery] = useState('');
    const [module, setModule] = useState('All Modules');
    const [applied, setApplied] = useState({ query: '', module: 'All Modules' });
    const [event, setEvent] = useState(null);

    const rows = AUDIT_ROWS.filter(
        (r) =>
            (applied.module === 'All Modules' || r.module === applied.module) &&
            (!applied.query || `${r.user} ${r.update} ${r.reference}`.toLowerCase().includes(applied.query.toLowerCase()))
    );

    return (
        <div>
            <NmTitle title="Audit Logs" sample />
            <div className="mb-3 grid grid-cols-2 gap-2 xl:grid-cols-5">
                {AUDIT_KPIS.map((k) => (
                    <KpiCard key={k.title} {...k} />
                ))}
            </div>
            <div className="mb-3 grid items-end gap-2 md:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]">
                <FieldLabel label="Search Audit Logs">
                    <NmInput value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search User, Claim, Action" />
                </FieldLabel>
                <FieldLabel label="From">
                    <DatePicker className="w-full" format="DD MMM YYYY" placeholder="Select From Date" />
                </FieldLabel>
                <FieldLabel label="To">
                    <DatePicker className="w-full" format="DD MMM YYYY" placeholder="Select To Date" />
                </FieldLabel>
                <FieldLabel label="Module">
                    <NmSelect value={module} onChange={setModule} options={['All Modules', 'Claims', 'Users', 'Reports', 'System', 'Data']} />
                </FieldLabel>
                <FieldLabel label="Action">
                    <NmSelect value="All Action" options={['All Action']} />
                </FieldLabel>
                <NmButton className="h-[38px] w-28" onClick={() => setApplied({ query, module })}>
                    Apply
                </NmButton>
            </div>
            <Card className="overflow-hidden">
                <h2 className="m-0 px-5 py-4 text-[17px] font-bold text-slate-900">Audit Logs Details</h2>
                <NmTable
                    rows={rows}
                    empty="No events match these filters"
                    minWidth={1000}
                    columns={[
                        { key: 'date', title: 'Date & Time', render: (r) => <>{r.date}<br />{r.time}</> },
                        { key: 'user', title: 'Users & Role', render: (r) => <>{r.user}<br />{r.role}</> },
                        { key: 'update', title: 'Update' },
                        { key: 'reference', title: 'Reference' },
                        { key: 'ip', title: 'IP/Devices' },
                        { key: 'module', title: 'Module' },
                        { key: 'status', title: 'Status', render: (r) => <StatusPill value={r.status} /> },
                        { key: 'action', title: 'Action', render: (r) => <NmButton variant="soft" onClick={() => setEvent(r)}>View</NmButton> },
                    ]}
                />
                <Pager current={1} total={1} />
            </Card>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
                <Card className="p-4">
                    <h2 className="m-0 mb-3 text-[17px] font-bold text-slate-900">Audit By Module</h2>
                    <ul className="m-0 list-none space-y-4 p-0">
                        {AUDIT_BY_MODULE.map((m) => (
                            <BarRow key={m.label} {...m} max={MAX_AUDIT} />
                        ))}
                    </ul>
                </Card>
                <Card className="p-4">
                    <h2 className="m-0 mb-3 text-[17px] font-bold text-slate-900">Security Summery</h2>
                    <dl className="m-0 space-y-3">
                        {SECURITY_SUMMARY.map(([k, v]) => (
                            <div key={k} className="flex justify-between text-[12.5px] font-semibold text-slate-800">
                                <dt>{k}</dt>
                                <dd className="m-0">{v}</dd>
                            </div>
                        ))}
                    </dl>
                    <NmButton variant="soft" className="mt-4 w-full" onClick={() => setApplied({ query: '', module: 'System' })}>
                        View Security Events
                    </NmButton>
                </Card>
            </div>

            <NmDrawer
                open={!!event}
                onClose={() => setEvent(null)}
                title="Audit Event Details"
                footer={
                    <div className="grid grid-cols-2 gap-2">
                        <NmButton variant="outline" onClick={() => setEvent(null)}>
                            Close
                        </NmButton>
                        <NmButton onClick={() => message.info('Not connected to the backend yet: nothing was exported.')}>Export Event</NmButton>
                    </div>
                }
            >
                {event ? (
                    <>
                        <DrawerSection title="Audit Event">
                            {[['Event ID', event.id], ['Date & Time', `${event.date} ${event.time}`], ['User / Role', `${event.user} / ${event.role}`], ['Module', event.module], ['Action', event.update], ['Reference', event.reference], ['Status', event.status], ['IP / Device', event.ip]].map(([label, value]) => (
                                <FieldLabel key={label} label={label} required className="sm:col-span-2">
                                    <NmInput readOnly value={value} />
                                </FieldLabel>
                            ))}
                        </DrawerSection>
                        <p className="mb-1.5 text-[12.5px] font-medium">Change / Event Details</p>
                        <pre className="m-0 rounded-md bg-black p-3 font-sans text-[11.5px] leading-relaxed whitespace-pre-wrap text-white">
                            {`Action: ${event.update}\nReference: ${event.reference}\nPerformed By: ${event.user}\nTimestamp: ${event.date} ${event.time}\n\nPrevious Value: Existing Configuration/State\nNew Value: Updated Configuration/State\n\nPermission Check: PASSED\nAudit Record: STORED`}
                        </pre>
                    </>
                ) : null}
            </NmDrawer>
        </div>
    );
}
