// Throwaway dev-only preview helper. The controller deletes this at integration.
'use client';
import dynamic from 'next/dynamic';
const ParishMap = dynamic(() => import('../map/ParishMap'), { ssr: false });
export default ParishMap;
