import { hasActiveMainEnrollment, isDormitoryEligible } from '@amk/domain-students-model';

import { StudentsService } from './students.service';

describe('StudentsService', () => {
  let service: StudentsService;

  beforeEach(() => {
    service = new StudentsService();
  });

  it('фильтрует студентов по филиалу и потребности в общежитии', async () => {
    await service.loadStudents({ branchId: 'b-kzn', needsDormitory: true });

    expect(service.students().map((student) => student.id)).toEqual(['st-2']);
  });

  it('отдаёт льготную категорию по идентификатору', async () => {
    const category = await service.getBenefitCategory('bc-orphan');

    expect(category.name).toBe('Сирота');
    expect(category.priorityWeight).toBe(100);
  });

  it('создаёт студента вместе с зачислением и зачисления доступны по студенту', async () => {
    const student = await service.createStudent({
      userId: 'u-9',
      branchId: 'b-msk',
      needsDormitory: true,
      benefitCategoryId: 'bc-low-income',
      enrollment: {
        kind: 'main',
        academicYearId: 'ay-2025',
        branchId: 'b-msk',
        speciality: 'Поварское дело',
        form: 'full_time',
        startedAt: '2025-09-01',
      },
    });

    await service.loadEnrollments(student.id);

    expect(service.enrollments().map((enrollment) => enrollment.studentId)).toEqual([student.id]);
    expect(service.enrollments()[0]?.kind).toBe('main');
  });

  it('не даёт создать второе активное основное зачисление', async () => {
    await expect(
      service.createEnrollment('st-1', {
        kind: 'main',
        academicYearId: 'ay-2025',
        branchId: 'b-spb',
        speciality: 'Другая программа',
        form: 'full_time',
        startedAt: '2025-09-01',
      }),
    ).rejects.toThrow('Активное основное зачисление уже есть');
  });

  it('разрешает дополнительное зачисление без права на общежитие', async () => {
    const enrollment = await service.createEnrollment('st-1', {
      kind: 'additional',
      academicYearId: 'ay-2025',
      branchId: 'b-msk',
      speciality: 'Охрана труда',
      form: 'distance',
      startedAt: '2026-02-01',
    });

    const student = await service.getStudent('st-1');
    await service.loadEnrollments('st-1');

    expect(enrollment.kind).toBe('additional');
    expect(hasActiveMainEnrollment(student.id, service.enrollments())).toBe(true);
    expect(isDormitoryEligible(student, service.enrollments())).toBe(true);
  });

  it('удаляет студента вместе с его зачислениями', async () => {
    await service.deleteStudent('st-1');
    await service.loadEnrollments('st-1');

    await expect(service.getStudent('st-1')).rejects.toThrow();
    expect(service.enrollments()).toEqual([]);
  });
});
