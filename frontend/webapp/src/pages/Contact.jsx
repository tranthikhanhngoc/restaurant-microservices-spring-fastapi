import React from 'react';
import ContactHero from '../components/contact/ContactHero';
import LocationMap from '../components/contact/LocationMap';
import ServiceHours from '../components/contact/ServiceHours';
import GetInTouch from '../components/contact/GetInTouch';
import InquiryDetails from '../components/contact/InquiryDetails';

const Contact = () => {
    return ( 
        <main className="overflow-hidden"> 
            <ContactHero />
            <LocationMap />
            <ServiceHours />
            <GetInTouch />
            <InquiryDetails />
        </main>
    );
};

export default Contact;
