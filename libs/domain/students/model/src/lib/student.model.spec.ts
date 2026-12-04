import { Enrollment, hasActiveMainEnrollment, isDormitoryEligible, Student } from './student.model';

function enrollment(overrides: Partial<Enrollment> = {}): Enrollment {
  return {
    id: 'e-test',
    studentId: 'st-test',
    kind: 'main',
    academicYearId: 'ay-2025',
    branchId: 'b-test',
    speciality: 'Тестовая программа',
    form: 'full_time',
    status: 'active',
    startedAt: '2025-09-01',
    ...overrides,
  };
}

function student(overrides: Partial<Student> = {}): Student {
  return {
    id: 'st-test',
    userId: 'u-test',
    branchId: 'b-test',
    needsDormitory: true,
    benefitCategoryId: 'bc-general',
    status: 'active',
    ...overrides,
  };
}

describe('student domain helpers', () => {
  it('считает право на общежитие только по активному основному зачислению', () => {
    const activeMain = [enrollment()];
    const additionalOnly = [enrollment({ kind: 'additional' })];
    const completedMain = [enrollment({ status: 'completed' })];

    expect(hasActiveMainEnrollment('st-test', activeMain)).toBe(true);
    expect(isDormitoryEligible(student(), activeMain)).toBe(true);
    expect(isDormitoryEligible(student(), additionalOnly)).toBe(false);
    expect(isDormitoryEligible(student(), completedMain)).toBe(false);
  });

  it('не даёт права на общежитие неактивному профилю', () => {
    expect(isDormitoryEligible(student({ status: 'expelled' }), [enrollment()])).toBe(false);
  });
});
