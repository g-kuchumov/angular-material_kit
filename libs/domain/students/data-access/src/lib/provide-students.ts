import { Provider } from '@angular/core';

import { STUDENTS_API } from '@amk/domain-students-api';
import { StudentsService } from './students.service';

/** Единственная точка подключения домена студентов и сотрудников. */
export function provideStudents(): Provider[] {
  return [StudentsService, { provide: STUDENTS_API, useExisting: StudentsService }];
}
