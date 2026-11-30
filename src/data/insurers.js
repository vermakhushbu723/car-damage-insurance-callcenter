/**
 * General insurers for the Intimation "Insurer Name" dropdown, with the code
 * that fills "Insurer Code" when one is picked (IRDAI registration number).
 * A name typed by hand (not in this list) leaves the code for the agent to fill.
 */
export const INSURERS = [
    { name: 'United India Insurance Co. Ltd.', code: '545' },
    { name: 'The New India Assurance Co. Ltd.', code: '190' },
    { name: 'The Oriental Insurance Co. Ltd.', code: '556' },
    { name: 'National Insurance Co. Ltd.', code: '58' },
    { name: 'ICICI Lombard', code: '115' },
    { name: 'HDFC Ergo', code: '146' },
    { name: 'Bajaj Allianz', code: '113' },
    { name: 'Tata AIG', code: '108' },
    { name: 'Reliance General', code: '103' },
    { name: 'IFFCO Tokio', code: '106' },
    { name: 'Royal Sundaram', code: '102' },
    { name: 'Cholamandalam MS', code: '123' },
    { name: 'Future Generali', code: '132' },
    { name: 'Universal Sompo', code: '134' },
    { name: 'Shriram General', code: '137' },
    { name: 'SBI General', code: '144' },
    { name: 'Magma General', code: '149' },
    { name: 'Liberty General', code: '150' },
    { name: 'Kotak General', code: '152' },
    { name: 'Go Digit', code: '158' },
    { name: 'Acko General', code: '157' },
    { name: 'Demo Insurance Co', code: 'DEMO123' },
];

const BY_NAME = new Map(INSURERS.map((i) => [i.name.toLowerCase(), i.code]));

/** Code of a listed insurer (case-insensitive), else undefined. */
export const insurerCodeOf = (name) => BY_NAME.get(String(name ?? '').trim().toLowerCase());
