import { getStudentProfile } from '../api';

// 학생 정보가 저장된 사용자인지 확인
// 저장돼 있으면 추천 결과, 아니면 학생 정보 입력 화면이 기본 화면
export async function hasStudentProfile() {
  try {
    const profile = await getStudentProfile();
    return Boolean(profile) && profile.version != null;
  } catch {
    return false;
  }
}
