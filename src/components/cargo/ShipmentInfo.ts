// A shipment (one air waybill) can fill several ULDs. These helpers read that off the ULD list.

interface ShipmentUld {
  uld_id: string;
  awb_number?: string;
  section_name?: string;
  position?: string;
  shipment_part?: number;
  shipment_parts?: number;
  [key: string]: unknown;
}

/** "2/4" for a ULD that is one of several parts of its shipment, otherwise null. */
export const partLabel = (uld: ShipmentUld): string | null =>
  uld.shipment_parts && uld.shipment_parts > 1 ? `${uld.shipment_part}/${uld.shipment_parts}` : null;

/** The other ULDs carrying the same shipment, in part order. */
export const otherParts = <T extends ShipmentUld>(ulds: T[], uld: ShipmentUld): T[] =>
  ulds
    .filter(u => u.uld_id !== uld.uld_id && u.awb_number && u.awb_number === uld.awb_number)
    .sort((a, b) => (a.shipment_part || 0) - (b.shipment_part || 0));
