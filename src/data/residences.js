import rawResidenceCodes from './residence-codes.tsv?raw';

// 백엔드에서 제공한 거주지 코드 데이터
export const residenceCodes = rawResidenceCodes
  .trim()
  .split(/\r?\n/)
  .filter((line) => line.trim())
  .map((line) => {
    const [code, name] = line.trim().split(/\s+/, 2);
    const fullName = line.trim().slice(code.length).trim();

    const [province, ...districtParts] = fullName.split(/\s+/);

    return {
      code,
      name: fullName,
      province,
      district: districtParts.join(' '),
    };
  });

// 시·도 목록
export const provinces = [
  ...new Set(residenceCodes.map((item) => item.province)),
];

// 선택한 시·도의 시·군·구 목록
export const getDistricts = (province) =>
  residenceCodes.filter(
    (item) => item.province === province
  );

// 주소 코드로 지역 정보 찾기
export const getResidenceByCode = (code) =>
  residenceCodes.find(
    (item) => item.code === String(code)
  ) ?? null;

// 시·도 및 시·군·구로 주소 코드 찾기
export const getResidenceCode = (province, district) =>
  residenceCodes.find(
    (item) =>
      item.province === province &&
      item.district === district
  )?.code ?? null;