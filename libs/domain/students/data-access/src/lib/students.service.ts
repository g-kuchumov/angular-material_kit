import { computed, Injectable, signal } from '@angular/core';

import {
  BenefitCategory,
  BenefitCategoryId,
  CreateEnrollmentRequest,
  CreateStaffRequest,
  CreateStudentRequest,
  Enrollment,
  EnrollmentId,
  StaffId,
  StaffMember,
  StaffQuery,
  Student,
  StudentId,
  StudentQuery,
  UpdateEnrollmentRequest,
  UpdateStaffRequest,
  UpdateStudentRequest,
} from '@amk/domain-students-model';
import { StudentsApi } from '@amk/domain-students-api';

const SEED_BENEFIT_CATEGORIES: readonly BenefitCategory[] = [
  { id: 'bc-general', code: 'general', name: 'Общая категория', priorityWeight: 0, isActive: true },
  { id: 'bc-orphan', code: 'orphan', name: 'Сирота', priorityWeight: 100, isActive: true },
  { id: 'bc-disabled', code: 'disabled', name: 'Инвалид', priorityWeight: 90, isActive: true },
  { id: 'bc-low-income', code: 'low_income', name: 'Малоимущая семья', priorityWeight: 70, isActive: true },
  { id: 'bc-large-family', code: 'large_family', name: 'Многодетная семья', priorityWeight: 60, isActive: true },
];

const SEED_ENROLLMENTS: readonly Enrollment[] = [
  {
    id: 'e-1',
    studentId: 'st-1',
    kind: 'main',
    academicYearId: 'ay-2025',
    branchId: 'b-spb',
    speciality: 'Информационные системы',
    group: 'ИС-21',
    course: 3,
    form: 'full_time',
    status: 'active',
    startedAt: '2024-09-01',
  },
  {
    id: 'e-2',
    studentId: 'st-1',
    kind: 'additional',
    academicYearId: 'ay-2025',
    branchId: 'b-kzn',
    speciality: 'Веб-разработка',
    form: 'distance',
    status: 'active',
    startedAt: '2025-10-01',
    endsAt: '2026-03-31',
  },
  {
    id: 'e-3',
    studentId: 'st-2',
    kind: 'main',
    academicYearId: 'ay-2025',
    branchId: 'b-kzn',
    speciality: 'Сварочное производство',
    group: 'СВ-11',
    course: 1,
    form: 'full_time',
    status: 'active',
    startedAt: '2025-09-01',
  },
  {
    id: 'e-4',
    studentId: 'st-3',
    kind: 'additional',
    academicYearId: 'ay-2025',
    branchId: 'b-msk',
    speciality: 'Водитель категории B',
    form: 'evening',
    status: 'active',
    startedAt: '2025-11-01',
    endsAt: '2026-02-28',
  },
];

const SEED_STUDENTS: readonly Student[] = [
  {
    id: 'st-1',
    userId: 'u-3',
    branchId: 'b-spb',
    needsDormitory: true,
    benefitCategoryId: 'bc-general',
    status: 'active',
    enrolledAt: '2024-09-01',
  },
  {
    id: 'st-2',
    userId: 'u-7',
    branchId: 'b-kzn',
    needsDormitory: true,
    benefitCategoryId: 'bc-orphan',
    status: 'active',
    enrolledAt: '2025-09-01',
    parent: { fullName: 'Сидорова Ольга Ивановна', phone: '+7 900 200-00-07' },
  },
  {
    id: 'st-3',
    userId: 'u-8',
    branchId: 'b-msk',
    needsDormitory: false,
    benefitCategoryId: 'bc-general',
    status: 'active',
    enrolledAt: '2025-11-01',
  },
];

const SEED_STAFF: readonly StaffMember[] = [
  { id: 'sm-1', userId: 'u-5', branchId: 'b-spb', position: 'commandant', status: 'active' },
  { id: 'sm-2', userId: 'u-6', branchId: 'b-spb', position: 'accountant', status: 'active' },
  { id: 'sm-3', userId: 'u-1', branchId: 'b-root', position: 'admin', status: 'active' },
];

@Injectable()
export class StudentsService implements StudentsApi {
  private readonly studentState = signal<readonly Student[]>(SEED_STUDENTS);

  private readonly staffState = signal<readonly StaffMember[]>(SEED_STAFF);

  private readonly enrollmentState = signal<readonly Enrollment[]>(SEED_ENROLLMENTS);

  private readonly enrollmentStudentState = signal<StudentId | null>(null);

  private readonly benefitState = signal<readonly BenefitCategory[]>(SEED_BENEFIT_CATEGORIES);

  private readonly studentQueryState = signal<StudentQuery>({});

  private readonly staffQueryState = signal<StaffQuery>({});

  private readonly loadingState = signal(false);

  private nextStudentId = SEED_STUDENTS.length + 1;

  private nextEnrollmentId = SEED_ENROLLMENTS.length + 1;

  private nextStaffId = SEED_STAFF.length + 1;

  public readonly students = computed<readonly Student[]>(() => {
    const query = this.studentQueryState();
    const search = query.search?.trim().toLowerCase();

    return this.studentState().filter((student) => {
      const matchesSearch = !search || student.id.toLowerCase().includes(search) || student.userId.toLowerCase().includes(search);
      const matchesBranch = !query.branchId || student.branchId === query.branchId;
      const matchesStatus = !query.status || student.status === query.status;
      const matchesNeeds = query.needsDormitory === undefined || student.needsDormitory === query.needsDormitory;
      return matchesSearch && matchesBranch && matchesStatus && matchesNeeds;
    });
  });

  public readonly staff = computed<readonly StaffMember[]>(() => {
    const query = this.staffQueryState();
    const search = query.search?.trim().toLowerCase();

    return this.staffState().filter((member) => {
      const matchesSearch = !search || member.id.toLowerCase().includes(search) || member.userId.toLowerCase().includes(search);
      const matchesBranch = !query.branchId || member.branchId === query.branchId;
      const matchesPosition = !query.position || member.position === query.position;
      const matchesStatus = !query.status || member.status === query.status;
      return matchesSearch && matchesBranch && matchesPosition && matchesStatus;
    });
  });

  public readonly enrollments = computed<readonly Enrollment[]>(() => {
    const studentId = this.enrollmentStudentState();
    return studentId === null
      ? this.enrollmentState()
      : this.enrollmentState().filter((enrollment) => enrollment.studentId === studentId);
  });

  public readonly benefitCategories = this.benefitState.asReadonly();

  public readonly loading = this.loadingState.asReadonly();

  public loadStudents(query: StudentQuery = {}): Promise<void> {
    this.studentQueryState.set(query);
    return Promise.resolve();
  }

  public getStudent(id: StudentId): Promise<Student> {
    return this.findStudent(id);
  }

  public createStudent(input: CreateStudentRequest): Promise<Student> {
    const student: Student = {
      id: `st-${this.nextStudentId++}`,
      userId: input.userId,
      branchId: input.branchId,
      parent: input.parent,
      needsDormitory: input.needsDormitory ?? false,
      benefitCategoryId: input.benefitCategoryId ?? 'bc-general',
      status: input.status ?? 'active',
      enrolledAt: input.enrolledAt,
    };

    const enrollment = this.createEnrollmentRecord(student.id, input.enrollment);
    this.studentState.update((students) => [...students, student]);
    this.enrollmentState.update((enrollments) => [...enrollments, enrollment]);
    return Promise.resolve(student);
  }

  public updateStudent(id: StudentId, patch: UpdateStudentRequest): Promise<Student> {
    const current = this.studentState().find((student) => student.id === id);
    if (!current) {
      return Promise.reject(new Error(`Студент ${id} не найден`));
    }

    const next: Student = {
      ...current,
      ...(patch.branchId !== undefined ? { branchId: patch.branchId } : {}),
      ...(patch.parent !== undefined ? { parent: patch.parent } : {}),
      ...(patch.needsDormitory !== undefined ? { needsDormitory: patch.needsDormitory } : {}),
      ...(patch.benefitCategoryId !== undefined ? { benefitCategoryId: patch.benefitCategoryId } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
    };
    this.studentState.update((students) => students.map((student) => (student.id === id ? next : student)));
    return Promise.resolve(next);
  }

  public deleteStudent(id: StudentId): Promise<void> {
    this.studentState.update((students) => students.filter((student) => student.id !== id));
    this.enrollmentState.update((enrollments) => enrollments.filter((enrollment) => enrollment.studentId !== id));
    return Promise.resolve();
  }

  public loadEnrollments(studentId: StudentId): Promise<void> {
    this.enrollmentStudentState.set(studentId);
    return Promise.resolve();
  }

  public createEnrollment(studentId: StudentId, input: CreateEnrollmentRequest): Promise<Enrollment> {
    const student = this.studentState().find((item) => item.id === studentId);
    if (!student) {
      return Promise.reject(new Error(`Студент ${studentId} не найден`));
    }
    this.assertNoActiveMainEnrollment(input, studentId);

    const enrollment = this.createEnrollmentRecord(studentId, input);
    this.enrollmentState.update((enrollments) => [...enrollments, enrollment]);
    return Promise.resolve(enrollment);
  }

  public updateEnrollment(id: EnrollmentId, patch: UpdateEnrollmentRequest): Promise<Enrollment> {
    const current = this.enrollmentState().find((enrollment) => enrollment.id === id);
    if (!current) {
      return Promise.reject(new Error(`Зачисление ${id} не найдено`));
    }

    if (patch.status === 'active' && current.kind === 'main') {
      const conflict = this.enrollmentState().some(
        (enrollment) =>
          enrollment.id !== id &&
          enrollment.studentId === current.studentId &&
          enrollment.kind === 'main' &&
          enrollment.status === 'active',
      );
      if (conflict) {
        return Promise.reject(new Error('Активное основное зачисление уже есть'));
      }
    }

    const next: Enrollment = {
      ...current,
      ...(patch.branchId !== undefined ? { branchId: patch.branchId } : {}),
      ...(patch.speciality !== undefined ? { speciality: patch.speciality } : {}),
      ...(patch.group !== undefined ? { group: patch.group } : {}),
      ...(patch.course !== undefined ? { course: patch.course } : {}),
      ...(patch.form !== undefined ? { form: patch.form } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.startedAt !== undefined ? { startedAt: patch.startedAt } : {}),
      ...(patch.endsAt !== undefined ? { endsAt: patch.endsAt } : {}),
      ...(patch.qualification !== undefined ? { qualification: patch.qualification } : {}),
    };
    this.enrollmentState.update((enrollments) => enrollments.map((enrollment) => (enrollment.id === id ? next : enrollment)));
    return Promise.resolve(next);
  }

  public loadStaff(query: StaffQuery = {}): Promise<void> {
    this.staffQueryState.set(query);
    return Promise.resolve();
  }

  public getStaffMember(id: StaffId): Promise<StaffMember> {
    const member = this.staffState().find((item) => item.id === id);
    return member ? Promise.resolve(member) : Promise.reject(new Error(`Сотрудник ${id} не найден`));
  }

  public createStaff(input: CreateStaffRequest): Promise<StaffMember> {
    const member: StaffMember = {
      id: `sm-${this.nextStaffId++}`,
      userId: input.userId,
      branchId: input.branchId,
      position: input.position,
      status: 'active',
    };
    this.staffState.update((staff) => [...staff, member]);
    return Promise.resolve(member);
  }

  public updateStaff(id: StaffId, patch: UpdateStaffRequest): Promise<StaffMember> {
    const current = this.staffState().find((member) => member.id === id);
    if (!current) {
      return Promise.reject(new Error(`Сотрудник ${id} не найден`));
    }

    const next: StaffMember = {
      ...current,
      ...(patch.branchId !== undefined ? { branchId: patch.branchId } : {}),
      ...(patch.position !== undefined ? { position: patch.position } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
    };
    this.staffState.update((staff) => staff.map((member) => (member.id === id ? next : member)));
    return Promise.resolve(next);
  }

  public deleteStaff(id: StaffId): Promise<void> {
    this.staffState.update((staff) => staff.filter((member) => member.id !== id));
    return Promise.resolve();
  }

  public loadBenefitCategories(): Promise<void> {
    return Promise.resolve();
  }

  public getBenefitCategory(id: BenefitCategoryId): Promise<BenefitCategory> {
    const category = this.benefitState().find((item) => item.id === id);
    return category ? Promise.resolve(category) : Promise.reject(new Error(`Льготная категория ${id} не найдена`));
  }

  private findStudent(id: StudentId): Promise<Student> {
    const student = this.studentState().find((item) => item.id === id);
    return student ? Promise.resolve(student) : Promise.reject(new Error(`Студент ${id} не найден`));
  }

  private createEnrollmentRecord(studentId: StudentId, input: CreateEnrollmentRequest): Enrollment {
    return {
      id: `e-${this.nextEnrollmentId++}`,
      studentId,
      kind: input.kind,
      academicYearId: input.academicYearId,
      branchId: input.branchId,
      speciality: input.speciality,
      group: input.group,
      course: input.course,
      form: input.form,
      status: 'active',
      startedAt: input.startedAt,
      endsAt: input.endsAt,
      qualification: input.qualification,
    };
  }

  private assertNoActiveMainEnrollment(input: CreateEnrollmentRequest, studentId?: StudentId): void {
    if (input.kind !== 'main') {
      return;
    }

    const conflict = this.enrollmentState().some(
      (enrollment) =>
        enrollment.kind === 'main' &&
        enrollment.status === 'active' &&
        (studentId === undefined || enrollment.studentId === studentId),
    );
    if (conflict) {
      throw new Error('Активное основное зачисление уже есть');
    }
  }
}
