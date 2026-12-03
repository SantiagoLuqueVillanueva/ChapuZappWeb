export interface ApiError {
  message: string;
}

export interface ErrorValidacion {
  errors: {
    formErrors: string[];
    fieldErrors: Record<string, string[]>;
  };
}
