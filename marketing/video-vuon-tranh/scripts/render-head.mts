// tsx render-final.ts <draft.json> <out.html>
import { readFileSync, writeFileSync } from 'node:fs';
import { render } from '/private/tmp/claude-501/s/740957247455/scratchpad/head/packages/templates/src/index.ts';
import { toPreviewData } from '/private/tmp/claude-501/s/740957247455/scratchpad/head/apps/builder/src/wizard/state.ts';
const auth = JSON.parse(readFileSync(process.argv[2]!, 'utf8'));
const r = await fetch(`http://localhost:8788/drafts/${auth.code}`, { headers: { authorization: `Bearer ${auth.editToken}` } });
const d = await r.json();
const dd = d.data; dd.couple.bride.fullName = 'Trịnh Thảo Vy'; dd.couple.bride.shortName = ''; if (dd.gift?.bride) dd.gift.bride.accountName = 'TRINH THAO VY';
const data = toPreviewData(dd, { code: auth.code });
writeFileSync(process.argv[3]!, render(data as any, { preview: false, skipCover: false } as any));
console.log('ok', auth.code, d.status);
