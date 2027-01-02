import { lazy, Suspense } from "react";
import Header from "./components/Header.jsx";
import Hero from "./components/Hero.jsx";
import ParentStory from "./components/ParentStory.jsx";
import Services from "./components/Services.jsx";
import HowItWorks from "./components/HowItWorks.jsx";
import Testimonials from "./components/Testimonials.jsx";
import ContactSection from "./components/ContactSection.jsx";
import Footer from "./components/Footer.jsx";
import WhatsAppFab from "./components/WhatsAppFab.jsx";
import AccessibilityWidget from "./components/AccessibilityWidget.jsx";

// Separate downloads: most visitors never open the legal pages.
const PrivacyPolicy = lazy(() => import("./legal/PrivacyPolicy.jsx"));
const AccessibilityStatement = lazy(() => import("./legal/AccessibilityStatement.jsx"));

const routes = {
  "/privacy": PrivacyPolicy,
  "/accessibility": AccessibilityStatement,
};

function Home() {
  return (
    <>
      <Hero />
      <ContactSection />
      <ParentStory />
      <Services />
      <HowItWorks />
      <Testimonials />
    </>
  );
}

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const Page = routes[path] ?? Home;

  return (
    <div className="site" dir="rtl">
      <a className="skip-link" href="#main">
        דילוג לתוכן הראשי
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
          <Page />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppFab />
      <AccessibilityWidget />
    </div>
  );
}
