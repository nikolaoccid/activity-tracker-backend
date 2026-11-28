/** What the export needs to know, independent of how it is stored. */
export interface AttendanceExport {
  activityStatus: string;
  actualActivityCost: number;
  enrollmentDate: Date | null;
  unenrollmentDate: Date | null;
  activity: {
    activityName: string;
    activityPrice: number;
    projectAssociate: { clubName: string };
  };
}

export interface SchoolYearEnrolmentExport {
  status: string;
  dateOfEnrollment: Date;
  user: {
    guardianName: string;
    guardianSurname: string;
    email: string;
    mobilePhone: string;
    childName: string;
    childSurname: string;
    dateOfBirth: Date;
    oib: string;
    address: string;
    city: string;
    school: string;
  };
  studentOnActivity: AttendanceExport[];
}

export interface SchoolYearExport {
  startYear: number;
  enrolments: SchoolYearEnrolmentExport[];
}
