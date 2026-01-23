import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { ArrowLeft, Package } from 'lucide-react';
import { createPageUrl } from '@/utils';

export default function Manifest() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
      <div className="text-center">
        <Package className="w-16 h-16 text-slate-700 mx-auto mb-4" />
        <h1 className="text-2xl font-bold text-white mb-2">Manifest View</h1>
        <p className="text-slate-400 mb-6">
          Generate a cargo manifest from the dashboard first.
        </p>
        <Button asChild className="bg-blue-600 hover:bg-blue-700">
          <Link to={createPageUrl('Dashboard')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Go to Dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}