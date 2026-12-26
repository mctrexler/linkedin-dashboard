import '../styles/globals.css';
import "../styles/knowledgebase.css";
import { Analytics } from '@vercel/analytics/next';
import Script from "next/script";

export default function MyApp({ Component, pageProps }) {
    return <><Component {...pageProps} /><Analytics /><Script src="https://cdn.usefathom.com/script.js" data-site="MGNQFTOG" strategy="afterInteractive" /></>;
}
