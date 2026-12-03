import test from 'node:test';
import assert from 'node:assert/strict';
import { peruDepartments, peruDistrict, peruProvinces } from './PeruUbigeo.ts';

test('el catálogo distrital INEI conserva cobertura y códigos jerárquicos sin duplicados', () => {
  const provinces = peruDepartments.flatMap(department => department.provinces);
  const districts = provinces.flatMap(province => province.districts);
  assert.equal(peruDepartments.length, 25);
  assert.equal(provinces.length, 196);
  assert.equal(districts.length, 1890);
  assert.equal(new Set(districts.map(district => district.code)).size, districts.length);
  for (const department of peruDepartments) {
    assert.match(department.code, /^[0-9]{2}$/);
    for (const province of department.provinces) {
      assert.match(province.code, new RegExp(`^${department.code}[0-9]{2}$`));
      for (const district of province.districts) {
        assert.match(district.code, new RegExp(`^${province.code}[0-9]{2}$`));
      }
    }
  }
});

test('cada departamento limita sus provincias y cada provincia sus distritos declarados', () => {
  assert.equal(peruProvinces('15').find(province => province.code === '1501')?.name, 'LIMA');
  assert.equal(peruProvinces('21').find(province => province.code === '2111')?.name, 'SAN ROMAN');
  assert.equal(peruDistrict('15', '1501', '150140')?.name, 'SANTIAGO DE SURCO');
  assert.equal(peruDistrict('21', '2111', '211101')?.name, 'JULIACA');
  assert.equal(peruDistrict('21', '1501', '150140'), undefined);
  assert.deepEqual(peruProvinces(''), []);
});
