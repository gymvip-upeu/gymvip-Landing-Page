import districtCatalogue from './peru-ubigeo.json' with { type: 'json' };

// Fuente y extracción reproducible en scripts/generate-ubigeo.py.
export const peruDepartments = districtCatalogue;

export function peruProvinces(departmentCode: string) {
  return peruDepartments.find(department => department.code === departmentCode)?.provinces ?? [];
}

export function peruDistricts(departmentCode: string, provinceCode: string) {
  return peruProvinces(departmentCode).find(province => province.code === provinceCode)?.districts ?? [];
}

export function peruDistrict(departmentCode: string, provinceCode: string, districtCode: string) {
  return peruDistricts(departmentCode, provinceCode).find(district => district.code === districtCode);
}
