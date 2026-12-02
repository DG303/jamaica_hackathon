'use client';
import dynamic from 'next/dynamic';
const ParishMap = dynamic(() => import('./ParishMap'), { ssr: false });
export default ParishMap;
