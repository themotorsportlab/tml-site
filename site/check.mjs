// Lists what still has to be confirmed in site/company.json before the website may be published.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
export const outstanding = c => [
  !c.legalName && 'legalName: registered company name', c.registrationNumber !== false && !c.registrationNumber && 'registrationNumber: organisation number (or false to leave it out)', !c.postalAddress && 'postalAddress: postal address',
  !c.approved.privacyPolicy && 'approved.privacyPolicy: Privacy Policy reviewed', !c.approved.terms && 'approved.terms: Terms reviewed', !c.approved.heroImageRights && 'approved.heroImageRights: usage rights of the hero photograph confirmed',
].filter(Boolean);
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const open = outstanding(JSON.parse(readFileSync(new URL('./company.json', import.meta.url), 'utf8')));
  console.log(open.length ? 'Awaiting review:\n' + open.map(o => '  - ' + o).join('\n') : 'Ready to publish.');
  process.exit(open.length ? 1 : 0);
}
