import { InjectionToken, Signal } from '@angular/core';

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

/**
 * Контракт домена студентов и сотрудников.
 *
 * Домен отвечает за профили, зачисления и справочник льгот. Права на общежитие
 * проверяет backend; клиент использует `hasActiveMainEnrollment` только для UX.
 */
export interface StudentsApi {
  readonly students: Signal<readonly Student[]>;
  readonly staff: Signal<readonly StaffMember[]>;
  readonly enrollments: Signal<readonly Enrollment[]>;
  readonly benefitCategories: Signal<readonly BenefitCategory[]>;
  readonly loading: Signal<boolean>;

  loadStudents(query?: StudentQuery): Promise<void>;
  getStudent(id: StudentId): Promise<Student>;
  createStudent(input: CreateStudentRequest): Promise<Student>;
  updateStudent(id: StudentId, patch: UpdateStudentRequest): Promise<Student>;
  deleteStudent(id: StudentId): Promise<void>;

  loadEnrollments(studentId: StudentId): Promise<void>;
  createEnrollment(studentId: StudentId, input: CreateEnrollmentRequest): Promise<Enrollment>;
  updateEnrollment(id: EnrollmentId, patch: UpdateEnrollmentRequest): Promise<Enrollment>;

  loadStaff(query?: StaffQuery): Promise<void>;
  getStaffMember(id: StaffId): Promise<StaffMember>;
  createStaff(input: CreateStaffRequest): Promise<StaffMember>;
  updateStaff(id: StaffId, patch: UpdateStaffRequest): Promise<StaffMember>;
  deleteStaff(id: StaffId): Promise<void>;

  loadBenefitCategories(): Promise<void>;
  getBenefitCategory(id: BenefitCategoryId): Promise<BenefitCategory>;
}

export const STUDENTS_API = new InjectionToken<StudentsApi>('STUDENTS_API');
