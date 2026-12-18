import { LegalPage } from '../src/legal/LegalPage';
import { accountDeletion, deletionIntro } from '../src/legal/content';

// Public account deletion page (the "Delete account URL" in Google Play's Data safety form).
export default function DeleteAccount() {
 return <LegalPage title="Delete your Wedflow account" sections={accountDeletion} intro={deletionIntro} />;
}
