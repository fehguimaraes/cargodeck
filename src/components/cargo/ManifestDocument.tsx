import React from 'react';
import TextDocumentView from './TextDocumentView';
import { renderManifest } from './TextDocuments';

export default function ManifestDocument({ flightData, cargoData, manifestNumber, displayUnit = 'KG', status = undefined, lmc = undefined }) {
  if (!flightData || !cargoData) return null;
  return <TextDocumentView id="manifest-document" text={renderManifest({ flightData, cargoData, manifestNumber, unit: displayUnit, status, lmc })} />;
}
