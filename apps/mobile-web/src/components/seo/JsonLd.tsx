import React from 'react';

export const MedNivoStructuredData: React.FC = () => {
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'MedicalWebPage',
        '@id': 'https://mednivo.in/#webpage',
        'url': 'https://mednivo.in',
        'name': 'MedNivo - India\'s Connected Pharmaceutical Intelligence Network',
        'description': 'Real-time medicine discovery, verified LiveStock availability, and DPDP-compliant Smart Reserve across independent pharmacies in Gujarat.',
        'inLanguage': ['gu-IN', 'hi-IN', 'en-IN'],
        'audience': {
          '@type': 'Patient',
          'geographicArea': {
            '@type': 'State',
            'name': 'Gujarat',
            'containedInPlace': {
              '@type': 'Country',
              'name': 'India'
            }
          }
        }
      },
      {
        '@type': 'Drug',
        '@id': 'https://mednivo.in/medicine/augmentin-625-duo',
        'name': 'Augmentin 625 Duo Tablet',
        'activeIngredient': 'Amoxicillin (500mg) + Clavulanic Acid (125mg)',
        'dosageForm': 'Film-coated tablet',
        'prescriptionStatus': 'PrescriptionOnly',
        'warning': 'Schedule H1 Drug: To be sold by retail on the prescription of a Registered Medical Practitioner only.',
        'legalStatus': 'PrescriptionOnly'
      },
      {
        '@type': 'Pharmacy',
        '@id': 'https://mednivo.in/pharmacy/apollo-navrangpura',
        'name': 'Apollo Pharmacy - Navrangpura',
        'address': {
          '@type': 'PostalAddress',
          'streetAddress': 'Commerce Six Roads, Navrangpura',
          'addressLocality': 'Ahmedabad',
          'addressRegion': 'Gujarat',
          'postalCode': '380009',
          'addressCountry': 'IN'
        },
        'geo': {
          '@type': 'GeoCoordinates',
          'latitude': 23.0372,
          'longitude': 72.5518
        },
        'telephone': '+91 79 2630 1122',
        'openingHours': 'Mo-Su 08:00-23:00'
      },
      {
        '@type': 'FAQPage',
        'mainEntity': [
          {
            '@type': 'Question',
            'name': 'How does Smart Reserve protect medicine stock from double selling?',
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': 'When a pharmacy confirms a reservation, inventory is decremented on the billing POS and physically set aside for 60 minutes with a single-use signed QR code.'
            }
          },
          {
            '@type': 'Question',
            'name': 'What do the 5 availability labels mean on MedNivo?',
            'acceptedAnswer': {
              '@type': 'Answer',
              'text': 'MedNivo never shows stale stock: Live Synced (under 15m), Recently Confirmed (under 2h), Confirmation Required, Out of Stock, and Unknown.'
            }
          }
        ]
      }
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
    />
  );
};
