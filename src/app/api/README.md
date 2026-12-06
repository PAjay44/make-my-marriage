# API routes

Keep route handlers as HTTP adapters: parse and validate input, establish the caller's server-side scope, call a domain service, and map its result to the API contract. Never authorize from path IDs alone. Consult the API design draft and flag unresolved contract details before choosing behavior.
