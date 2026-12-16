import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText, Download, Printer, ChevronDown, AlertTriangle, Loader2 } from 'lucide-react';
import ManifestDocument from './ManifestDocument';
import NOTOCDocument from './NOTOCDocument';
import { renderManifest, renderNotoc, renderLmc, renderLoadsheet } from './TextDocuments';
import TextDocumentView from './TextDocumentView';
import type { Lmc } from './Lmc';

interface DocumentExportProps {
  flightData: { number: string; aircraft: string; departure: string; destination: string; date: string; weights_plan?: unknown; [key: string]: any };
  cargoData: any;
  manifestNumber: string;
  displayUnit: 'kg' | 'lbs';
  scenarioNote?: string;
  /** stage of the load, printed in the documents */
  status?: string;
  /** the LMC, when events have changed the load after the plan was issued */
  lmc?: Lmc | null;
  /** the cargo the loadsheet is made for: the issued plan until the loading is complete, then the real load */
  loadsheetCargo?: any;
  /** the Loadsheet edition (EDNO) once the loading plan is issued */
  loadsheetEdition?: { edition: number; revised: string[] } | null;
}

export default function DocumentExport({ flightData, cargoData, manifestNumber, displayUnit, scenarioNote, status, lmc, loadsheetCargo, loadsheetEdition }: DocumentExportProps) {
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
    
    const escape = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const documentContent = `<pre>${escape(currentText())}</pre>`;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${titleOf(previewType)} - ${manifestNumber}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Courier New', monospace; font-size: 11px; }
            pre { white-space: pre; }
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

  const input = { flightData, cargoData, manifestNumber, unit: displayUnit, status, lmc, loadsheetEdition };
  const hasLoadsheet = !!flightData?.weights_plan;
  const currentText = () => (previewType === 'notoc' ? renderNotoc : previewType === 'lmc' ? renderLmc : previewType === 'loadsheet' ? renderLoadsheet : renderManifest)(previewType === 'loadsheet' ? { ...input, cargoData: loadsheetCargo || cargoData } : input);
  const titleOf = (t: string) => (t === 'notoc' ? 'NOTOC' : t === 'lmc' ? 'LMC' : t === 'loadsheet' ? 'Loadsheet' : 'Cargo Manifest');

  const copyText = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    alert(`${label} copied to clipboard`);
  };

  const download = () => {
    const blob = new Blob([currentText()], { type: 'text/plain;charset=us-ascii' });
    const a = window.document.createElement('a');
    a.href = URL.createObjectURL(blob);
    // where the download attribute is ignored (some mobile browsers) the text opens in a new tab,
    // so the tab with the session is not replaced
    a.target = '_blank';
    a.rel = 'noopener';
    window.document.body.appendChild(a);
    a.download = `${previewType === 'notoc' ? 'NOTOC' : previewType === 'lmc' ? 'LMC' : previewType === 'loadsheet' ? 'LOADSHEET' : 'MANIFEST'}-${manifestNumber || 'CARGODECK'}.txt`;
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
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
          
          {hasLoadsheet && (
            <DropdownMenuItem onClick={() => openPreview('loadsheet')} className="text-white hover:bg-slate-700 cursor-pointer">
              <FileText className="w-4 h-4 mr-2" />
              View Loadsheet
            </DropdownMenuItem>
          )}
          {lmc && (
            <DropdownMenuItem onClick={() => openPreview('lmc')} className="text-amber-400 hover:bg-slate-700 cursor-pointer">
              <AlertTriangle className="w-4 h-4 mr-2" />
              View LMC
            </DropdownMenuItem>
          )}
          <DropdownMenuItem 
            onClick={() => copyText(renderManifest(input), 'Manifest')}
            className="text-white hover:bg-slate-700 cursor-pointer"
          >
            <Download className="w-4 h-4 mr-2" />
            Copy Manifest
          </DropdownMenuItem>
          {cargoData?.notocRequired && (
            <DropdownMenuItem 
              onClick={() => copyText(renderNotoc(input), 'NOTOC')}
              className="text-white hover:bg-slate-700 cursor-pointer"
            >
              <Download className="w-4 h-4 mr-2" />
              Copy NOTOC
            </DropdownMenuItem>
          )}
          {hasLoadsheet && (
            <DropdownMenuItem onClick={() => copyText(renderLoadsheet({ ...input, cargoData: loadsheetCargo || cargoData }), 'Loadsheet')} className="text-white hover:bg-slate-700 cursor-pointer">
              <Download className="w-4 h-4 mr-2" />
              Copy Loadsheet
            </DropdownMenuItem>
          )}
          {lmc && (
            <DropdownMenuItem onClick={() => copyText(renderLmc(input), 'LMC')} className="text-white hover:bg-slate-700 cursor-pointer">
              <Download className="w-4 h-4 mr-2" />
              Copy LMC
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto bg-slate-900 border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center justify-between">
              <span>
                {titleOf(previewType)} - {manifestNumber}
              </span>
              <span className="flex gap-2">
              <Button onClick={download} variant="outline" className="border-slate-600 text-black">
                <Download className="w-4 h-4 mr-2" />
                .txt
              </Button>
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
              </span>
            </DialogTitle>
          </DialogHeader>
          
          <div className="bg-white rounded-lg overflow-hidden">
            {previewType === 'manifest' ? (
              <ManifestDocument 
                flightData={flightData}
                cargoData={cargoData}
                manifestNumber={manifestNumber}
                displayUnit={displayUnit}
                status={status}
                lmc={lmc}
              />
            ) : previewType === 'loadsheet' ? (
              <TextDocumentView id="loadsheet-document" text={renderLoadsheet({ ...input, cargoData: loadsheetCargo || cargoData })} />
            ) : previewType === 'lmc' ? (
              <TextDocumentView id="lmc-document" text={renderLmc(input)} />
            ) : (
              <NOTOCDocument
                flightData={flightData}
                cargoData={cargoData}
                manifestNumber={manifestNumber}
                displayUnit={displayUnit}
                status={status}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
