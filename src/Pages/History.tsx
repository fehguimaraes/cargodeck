import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReactNode } from 'react';
// import { useQuery } from '@tanstack/react-query';
// import { base44 } from '@/api/base44Client';
import { ArrowLeft, Package, Plane, Calendar, Weight, FileText } from 'lucide-react';
import { createPageUrl } from '@/utils';
// import { format } from 'date-fns';

export default function History() {
  // Temporarily disabled until Base44 is configured
  const flights = [];
  const isLoading = false;

  // const { data: flights, isLoading } = useQuery({
  //   queryKey: ['flights'],
  //   queryFn: () => base44.entities.Flight.list('-created_date', 20),
  //   initialData: []
  // });

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button asChild variant="ghost" className="text-slate-400 hover:text-white">
                <Link to={createPageUrl('Dashboard')}>
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back
                </Link>
              </Button>
              <div>
                <h1 className="text-xl font-bold text-white">Flight History</h1>
                <p className="text-xs text-slate-400">Previously generated manifests (Feature Coming Soon)</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6">
        <div className="text-center py-16">
          <Package className="w-16 h-16 text-slate-700 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">History Feature Coming Soon</h2>
          <p className="text-slate-400 mb-6">
            Flight history tracking requires backend integration.
          </p>
          <Button asChild className="bg-blue-600 hover:bg-blue-700">
            <Link to={createPageUrl('Dashboard')}>
              <Plane className="w-4 h-4 mr-2" />
              Go to Dashboard
            </Link>
          </Button>
        </div>
      </main>
    </div>
  );
}