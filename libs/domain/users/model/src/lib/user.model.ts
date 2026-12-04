/** Идентификатор пользователя. */
export type UserId = string;

/** Идентификатор подразделения, задающий границу видимости прав. */
export type DepartmentId = string;

/** Состояние учётной записи. */
export type UserStatus = 'active' | 'disabled' | 'pending';

/** Пол пользователя (источник истины для доменных правил). */
export type Gender = 'male' | 'female';

/** Бизнес-роль — производная от наличия профилей (Student/StaffMember). */
export type BusinessRole = 'STUDENT' | 'STAFF';

/** Страница результата. */
export interface Paged<T> {
  readonly items: readonly T[];
  readonly total: number;
  readonly page: number;
  readonly size: number;
}

/** Домен пользователя, видимый список/другим пользователям. */
export interface UserSummary {
  readonly id: UserId;
  readonly login: string;
  readonly email: string;
  readonly lastName: string;
  readonly firstName: string;
  readonly middleName?: string;
  /** Удобное отображаемое имя (производное от ФИО). */
  readonly displayName: string;
  readonly gender: Gender;
  readonly phone?: string;
  readonly departmentId: DepartmentId;
  readonly status: UserStatus;
  readonly avatarUrl?: string;
  /** Производное от наличия доменных профилей; не задаётся клиентом. */
  readonly roles?: readonly BusinessRole[];
  /** Read-модель доменных профилей для карточки (заполняется сервером). */
  readonly studentProfile?: StudentProfileView;
  readonly staffProfile?: StaffProfileView;
}

/** Зачисление студента (read-модель для профиля; источник истины — домен settlements/students). */
export interface StudentEnrollmentView {
  readonly kind: 'main' | 'additional';
  readonly speciality: string;
  readonly group?: string;
  readonly course?: number;
  readonly branchName: string;
  readonly status: 'active' | 'completed' | 'expelled' | 'leave';
}

/** Профиль студента для отображения в карточке пользователя (look-ahead). */
export interface StudentProfileView {
  readonly branchName: string;
  readonly status: 'active' | 'graduated' | 'expelled' | 'leave';
  readonly needsDormitory: boolean;
  readonly benefitCategoryName?: string;
  readonly enrollments: readonly StudentEnrollmentView[];
}

/** Профиль сотрудника для отображения в карточке пользователя (look-ahead). */
export interface StaffProfileView {
  readonly branchName: string;
  readonly position: 'teacher' | 'commandant' | 'admin' | 'accountant' | 'other';
  readonly status: 'active' | 'dismissed';
}

/** Расширенная карточка пользователя для администратора. */
export interface UserDetail extends UserSummary {
  readonly address?: string;
  readonly photoUrl?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly lastLoginAt?: string;
  /** Доменные профили (опционально, для look-ahead отображения в профиле). */
  readonly studentProfile?: StudentProfileView;
  readonly staffProfile?: StaffProfileView;
}

/** Параметры поиска пользователей. */
export interface UserSearchQuery {
  readonly search?: string;
  readonly departmentId?: DepartmentId;
  readonly page?: number;
  readonly size?: number;
}

/** Самообслуживание: только контактные данные; ФИО и идентификацию меняет администратор. */
export interface UpdateProfileRequest {
  readonly email?: string;
  readonly phone?: string;
  readonly avatarUrl?: string;
}

/** Административное создание: пароль и роль задаются отдельным контрактом. */
export interface CreateUserRequest {
  readonly login: string;
  readonly email: string;
  readonly lastName: string;
  readonly firstName: string;
  readonly middleName?: string;
  readonly gender: Gender;
  readonly phone?: string;
  readonly departmentId: DepartmentId;
  readonly status?: UserStatus;
}

/** Административное изменение карточки пользователя. */
export interface UpdateUserRequest {
  readonly login?: string;
  readonly email?: string;
  readonly lastName?: string;
  readonly firstName?: string;
  readonly middleName?: string;
  readonly gender?: Gender;
  readonly phone?: string;
  readonly departmentId?: DepartmentId;
  readonly status?: UserStatus;
}

/** Формирует отображаемое имя из ФИО. */
export function formatUserDisplayName(user: {
  readonly lastName: string;
  readonly firstName: string;
  readonly middleName?: string;
}): string {
  return [user.lastName, user.firstName, user.middleName].filter(Boolean).join(' ');
}
