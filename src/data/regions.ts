/**
 * Which state is in which region, for the buttons above the state cards on the home page (phase 3, HP15).
 * Same order as the button words in COPY.regs: North, South, East, West, Central, North-East.
 * Every state and UT is in exactly one region (checked by scripts/build-home-data.mjs).
 */
export const REGIONS: string[][] = [
  ['chandigarh', 'delhi', 'haryana', 'himachal-pradesh', 'jammu-and-kashmir', 'ladakh', 'punjab', 'rajasthan', 'uttar-pradesh', 'uttarakhand'],
  ['andaman-and-nicobar-islands', 'andhra-pradesh', 'karnataka', 'kerala', 'lakshadweep', 'puducherry', 'tamil-nadu', 'telangana'],
  ['bihar', 'jharkhand', 'odisha', 'west-bengal'],
  ['dadra-and-nagar-haveli-and-daman-and-diu', 'goa', 'gujarat', 'maharashtra'],
  ['chhattisgarh', 'madhya-pradesh'],
  ['arunachal-pradesh', 'assam', 'manipur', 'meghalaya', 'mizoram', 'nagaland', 'sikkim', 'tripura'],
];
