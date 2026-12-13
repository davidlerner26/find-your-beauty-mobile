import { addArea, areaFromAddress, ServiceArea } from '../models/service-areas';

// A confirmed address brings its state and city along: they are added to the areas, unless they are already there (more can
// be added by hand)
export const withAddressArea = (areas: ServiceArea[], address: string) => {
  const area = areaFromAddress(address);
  return area ? addArea(areas, area) : areas;
};
