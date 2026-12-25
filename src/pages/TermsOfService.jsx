import LegalPage from '../components/LegalPage';

const TermsOfService = () => (
  <LegalPage
    title="Terms of Service"
    updated="April 2026"
    sections={[
      { title: '1. Acceptance of Terms', body: 'By accessing or using the Caballero Casual website, you agree to be bound by these Terms of Service. If you do not agree, please do not use our services.' },
      { title: '2. Products & Pricing', body: 'We strive to display accurate product information and pricing. However, errors may occur. We reserve the right to correct any errors and cancel orders if necessary. Prices are subject to change without notice.' },
      { title: '3. Orders & Payments', body: 'When you place an order, you agree to provide current and accurate payment information. We accept major credit cards and digital payment methods. Order confirmation does not guarantee acceptance; we may cancel orders at our discretion.' },
      { title: '4. Shipping & Returns', body: 'Shipping times are estimates. We offer free shipping on orders above ₹1,999. Returns are accepted within 30 days of delivery, provided items are unused and in original packaging.' },
      { title: '5. Intellectual Property', body: 'All content on this site (logos, images, text, designs) is the property of Caballero Casual and protected by copyright laws. Unauthorized use is prohibited.' },
      { title: '6. Limitation of Liability', body: 'To the fullest extent permitted by law, Caballero Casual shall not be liable for any indirect, incidental, or consequential damages arising from your use of our services.' },
      { title: '7. Contact Us', body: <>Questions about these Terms? Contact us at <a href="mailto:legal@caballerocasual.com" className="text-espresso underline underline-offset-4">legal@caballerocasual.com</a>.</> },
    ]}
  />
);

export default TermsOfService;
