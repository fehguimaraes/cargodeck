import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText, Download, Printer, ChevronDown, AlertTriangle, Loader2 } from 'lucide-react';
import ManifestDocument from './ManifestDocument';
import NOTOCDocument from './NOTOCDocument';

interface DocumentExportProps {
  flightData: { number: string; aircraft: string; departure: string; destination: string; date: string };
  cargoData: any;
  manifestNumber: string;
  displayUnit: 'kg' | 'lbs';
  scenarioNote?: string;
}

export default function DocumentExport({ flightData, cargoData, manifestNumber, displayUnit, scenarioNote }: DocumentExportProps) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewType, setPreviewType] = useState('manifest');
  const [isPrinting, setIsPrinting] = useState(false);

  const openPreview = (type) => {
    setPreviewType(type);
    setPreviewOpen(true);
  };

  const handlePrint = async () => {
    setIsPrinting(true);
    
    // Create a new window with the document
    const printWindow = window.open('', '_blank');
    
    const documentContent = previewType === 'manifest' 
      ? document.getElementById('manifest-document')?.outerHTML
      : document.getElementById('notoc-document')?.outerHTML;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${previewType === 'manifest' ? 'Cargo Manifest' : 'NOTOC'} - ${manifestNumber}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Courier New', monospace; font-size: 11px; }
            @media print {
              body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
            }
          </style>
        </head>
        <body>
          ${documentContent}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    
    setTimeout(() => {
      printWindow.print();
      setIsPrinting(false);
    }, 500);
  };

  const copyToClipboard = async () => {
    const textContent = generatePlainTextManifest(flightData, cargoData, manifestNumber, displayUnit);
    await navigator.clipboard.writeText(textContent);
    alert('Manifest copied to clipboard');
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button className="bg-blue-600 hover:bg-blue-700">
            <FileText className="w-4 h-4 mr-2" />
            Documents
            <ChevronDown className="w-4 h-4 ml-2" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="bg-slate-800 border-slate-700">
          <DropdownMenuItem 
            onClick={() => openPreview('manifest')}
            className="text-white hover:bg-slate-700 cursor-pointer"
          >
            <FileText className="w-4 h-4 mr-2" />
            View Cargo Manifest
          </DropdownMenuItem>
          
          {cargoData?.notocRequired && (
            <DropdownMenuItem 
              onClick={() => openPreview('notoc')}
              className="text-amber-400 hover:bg-slate-700 cursor-pointer"
            >
              <AlertTriangle className="w-4 h-4 mr-2" />
              View NOTOC
            </DropdownMenuItem>
          )}
          
          <DropdownMenuItem 
            onClick={copyToClipboard}
            className="text-white hover:bg-slate-700 cursor-pointer"
          >
            <Download className="w-4 h-4 mr-2" />
            Copy to Clipboard
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center justify-between">
              <span>
                {previewType === 'manifest' ? 'Cargo Manifest' : 'NOTOC'} - {manifestNumber}
              </span>
              <Button 
                onClick={handlePrint} 
                variant="outline" 
                className="border-slate-600 text-black"
                disabled={isPrinting}
              >
                {isPrinting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Printer className="w-4 h-4 mr-2" />
                )}
                Print
              </Button>
            </DialogTitle>
          </DialogHeader>
          
          <div className="bg-white rounded-lg overflow-hidden">
            {previewType === 'manifest' ? (
              <ManifestDocument 
                flightData={flightData}
                cargoData={cargoData}
                manifestNumber={manifestNumber}
                displayUnit={displayUnit}
              />
            ) : (
              <NOTOCDocument
                flightData={flightData}
                cargoData={cargoData}
                manifestNumber={manifestNumber}
                displayUnit={displayUnit}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Generate plain text version for clipboard
function generatePlainTextManifest(flightData, cargoData, manifestNumber, displayUnit) {
  const lines = [];
  const divider = '='.repeat(60);
  
  lines.push(divider);
  lines.push('CARGO MANIFEST - SIMULATION DOCUMENT');
  lines.push(`Manifest: ${manifestNumber}`);
  if (cargoData.seed) lines.push(`Seed: ${cargoData.seed}`);
  lines.push(divider);
  lines.push('');
  lines.push(`Flight: ${flightData.flight_number}`);
  lines.push(`Route: ${flightData.origin} → ${flightData.destination}`);
  lines.push(`Aircraft: ${flightData.aircraft_type}`);
  lines.push('');
  lines.push(divider);
  lines.push('LOAD SUMMARY');
  lines.push(divider);
  lines.push(`Total Cargo: ${Math.round(cargoData.totalWeight).toLocaleString()} ${displayUnit}`);
  lines.push(`ULD Count: ${cargoData.ulds.length}`);
  lines.push(`Utilization: ${cargoData.payloadUtilization}%`);
  lines.push(`Est. CG: ${cargoData.cgPosition}% MAC`);
  lines.push('');
  lines.push(divider);
  lines.push('ULD MANIFEST');
  lines.push(divider);
  
  cargoData.ulds.forEach(uld => {
    lines.push(`${uld.uld_id.padEnd(12)} ${uld.position.padEnd(6)} ${String(Math.round(uld.weight)).padStart(6)} ${displayUnit}  ${uld.cargo_description}`);
  });
  
  lines.push('');
  lines.push(divider);
  lines.push('SIMULATION DOCUMENT - NOT FOR REAL OPERATIONS');
  lines.push(divider);
  
  return lines.join('\n');
}