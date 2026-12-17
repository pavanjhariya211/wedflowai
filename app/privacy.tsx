import { LegalPage } from '../src/legal/LegalPage';
import { privacy, privacySummary } from '../src/legal/content';

export default function Privacy() {
 return <LegalPage title="Privacy Policy" sections={privacy} summary={privacySummary}
  intro="This policy explains what personal data Wedflow collects, why, who can see it, and how you can see, correct or delete it." />;
}
