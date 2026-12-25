import LegalPage from '../components/LegalPage';

const mail = (addr) => <a href={`mailto:${addr}`} className="text-espresso underline underline-offset-4">{addr}</a>;

const PrivacyPolicy = () => (
  <LegalPage
    title="Privacy Policy"
    updated="April 2026"
    sections={[
      { title: '1. Information We Collect', body: 'At Caballero Casual, we collect information you provide directly to us, such as when you create an account, place an order, or contact us. This may include your name, email address, phone number, shipping address, and payment details.' },
      { title: '2. How We Use Your Information', body: 'We use your information to process orders, communicate with you about your purchases, personalize your shopping experience, and improve our services. We never sell your personal data to third parties.' },
      { title: '3. Data Security', body: 'We implement industry-standard security measures to protect your personal information. All transactions are encrypted using SSL technology.' },
      { title: '4. Your Rights', body: <>You have the right to access, correct, or delete your personal information. Contact us at {mail('privacy@caballerocasual.com')} for any privacy-related requests.</> },
      { title: '5. Contact Us', body: <>If you have questions about this Privacy Policy, please contact us at {mail('hello@caballerocasual.com')}.</> },
    ]}
  />
);

export default PrivacyPolicy;
