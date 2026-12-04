import { BranchId } from '@amk/domain-branches-model';
import { Gender, UserId, UserSummary } from '@amk/domain-users-model';

/** Идентификатор студента. */
export type StudentId = string;

/** Идентификатор зачисления. */
export type EnrollmentId = string;

/** Идентификатор сотрудника. */
export type StaffId = string;

/** Идентификатор льготной категории. */
export type BenefitCategoryId = string;

/** Профильный статус студента для домена общежитий. */
export type StudentStatus = 'active' | 'graduated' | 'expelled' | 'leave';

/**
 * Вид обучения: основное или дополнительное (ДПО).
 * Право на общежитие даёт только активное основное зачисление.
 */
export type EnrollmentKind = 'main' | 'additional';

/** Состояние зачисления. */
export type EnrollmentStatus = 'active' | 'completed' | 'expelled' | 'leave';

/** Форма обучения. */
export type StudyForm = 'full_time' | 'part_time' | 'evening' | 'distance';

/** Зачисление студента на программу. */
export interface Enrollment {
  readonly id: EnrollmentId;
  readonly studentId: StudentId;
  readonly kind: EnrollmentKind;
  readonly academicYearId: string;
  readonly branchId: BranchId;
  readonly speciality: string;
  readonly group?: string;
  readonly course?: number;
  readonly form: StudyForm;
  readonly status: EnrollmentStatus;
  readonly startedAt: string;
  readonly endsAt?: string;
  readonly qualification?: string;
}

/** Родители или опекуны — чувствительные данные карточки. */
export interface StudentParent {
  readonly fullName?: string;
  readonly phone?: string;
  readonly address?: string;
}

/**
 * Доменный профиль студента.
 *
 * `branchId` — якорь изоляции общежития: филиал основного обучения на момент
 * создания профиля. Дополнительное зачисление в другом филиале его не меняет.
 */
export interface Student {
  readonly id: StudentId;
  readonly userId: UserId;
  readonly branchId: BranchId;
  readonly parent?: StudentParent;
  readonly needsDormitory: boolean;
  readonly benefitCategoryId: BenefitCategoryId;
  readonly status: StudentStatus;
  readonly enrolledAt?: string;
}

/** Должность сотрудника в домене общежитий. */
export type StaffPosition = 'teacher' | 'commandant' | 'admin' | 'accountant' | 'other';

/** Доменный профиль сотрудника. */
export interface StaffMember {
  readonly id: StaffId;
  readonly userId: UserId;
  readonly branchId: BranchId;
  readonly position: StaffPosition;
  readonly status: 'active' | 'dismissed';
}

/** Льготная категория — редактируемый справочник. */
export interface BenefitCategory {
  readonly id: BenefitCategoryId;
  readonly code: string;
  readonly name: string;
  /** Выше — раньше в очереди на заселение. */
  readonly priorityWeight: number;
  readonly isActive: boolean;
}

/** Карточка студента: профиль, пользователь, зачисления и льгота. */
export interface StudentDetail extends Student {
  readonly user: UserSummary;
  readonly enrollments: readonly Enrollment[];
  readonly benefitCategory?: BenefitCategory;
}

/** Параметры поиска студентов. */
export interface StudentQuery {
  readonly search?: string;
  readonly branchId?: BranchId;
  readonly status?: StudentStatus;
  readonly needsDormitory?: boolean;
}

/** Параметры поиска сотрудников. */
export interface StaffQuery {
  readonly search?: string;
  readonly branchId?: BranchId;
  readonly position?: StaffPosition;
  readonly status?: StaffMember['status'];
}

/** Создание зачисления вместе с профилем или отдельно. */
export interface CreateEnrollmentRequest {
  readonly kind: EnrollmentKind;
  readonly academicYearId: string;
  readonly branchId: BranchId;
  readonly speciality: string;
  readonly group?: string;
  readonly course?: number;
  readonly form: StudyForm;
  readonly startedAt: string;
  readonly endsAt?: string;
  readonly qualification?: string;
}

/** Создание профиля студента: минимум одно зачисление, как требует backend. */
export interface CreateStudentRequest {
  readonly userId: UserId;
  readonly branchId: BranchId;
  readonly parent?: StudentParent;
  readonly needsDormitory?: boolean;
  readonly benefitCategoryId?: BenefitCategoryId;
  readonly status?: StudentStatus;
  readonly enrolledAt?: string;
  readonly enrollment: CreateEnrollmentRequest;
}

/** Изменение профиля студента без переписывания зачислений. */
export interface UpdateStudentRequest {
  readonly branchId?: BranchId;
  readonly parent?: StudentParent;
  readonly needsDormitory?: boolean;
  readonly benefitCategoryId?: BenefitCategoryId;
  readonly status?: StudentStatus;
}

/** Изменение зачисления. */
export interface UpdateEnrollmentRequest {
  readonly branchId?: BranchId;
  readonly speciality?: string;
  readonly group?: string;
  readonly course?: number;
  readonly form?: StudyForm;
  readonly status?: EnrollmentStatus;
  readonly startedAt?: string;
  readonly endsAt?: string;
  readonly qualification?: string;
}

/** Создание профиля сотрудника. */
export interface CreateStaffRequest {
  readonly userId: UserId;
  readonly branchId: BranchId;
  readonly position: StaffPosition;
}

/** Изменение профиля сотрудника. */
export interface UpdateStaffRequest {
  readonly branchId?: BranchId;
  readonly position?: StaffPosition;
  readonly status?: StaffMember['status'];
}

/** Есть ли у студента активное основное зачисление — единственное условие права на общежитие. */
export function hasActiveMainEnrollment(
  studentId: StudentId,
  enrollments: readonly Enrollment[],
): boolean {
  return enrollments.some(
    (enrollment) => enrollment.studentId === studentId && enrollment.kind === 'main' && enrollment.status === 'active',
  );
}

/**
 * Право на заселение: активный профиль + активное основное зачисление.
 * Дополнительное образование (ДПО) права на проживание не даёт.
 */
export function isDormitoryEligible(student: Student, enrollments: readonly Enrollment[]): boolean {
  return student.status === 'active' && hasActiveMainEnrollment(student.id, enrollments);
}

/** Пол студента берётся из учётной записи и участвует в гендерном правиле комнаты. */
export type StudentGender = Gender;
