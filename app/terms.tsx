import { LegalPage } from '../src/legal/LegalPage';
import { terms } from '../src/legal/content';

export default function Terms() {
 return <LegalPage title="Terms of Use" sections={terms}
  intro="These terms set out the rules for using Wedflow. Please read them with our Privacy Policy." />;
}
