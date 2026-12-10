import React from 'react';
import TextDocumentView from './TextDocumentView';
import { renderNotoc } from './TextDocuments';

export default function NOTOCDocument({ flightData, cargoData, manifestNumber, displayUnit = 'KG', status = undefined, lmc = undefined }) {
  if (!flightData || !cargoData || !cargoData.notocRequired) return null;
  return <TextDocumentView id="notoc-document" text={renderNotoc({ flightData, cargoData, manifestNumber, unit: displayUnit, status, lmc })} />;
}
