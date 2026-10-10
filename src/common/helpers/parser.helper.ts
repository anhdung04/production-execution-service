const stringToBoolean = (value?: string | boolean | null): boolean => {
    if (value === undefined || value === null || value === '') {
        return false;
    }
    if (typeof value === 'boolean') {
        return value;
    }
    if (typeof value === 'string') {
        const trimmed = value.trim().toLowerCase();
        if (trimmed === 'true' || trimmed === '1') return true;
        if (trimmed === 'false' || trimmed === '0') return false;
    }
    try {
        const result = JSON.parse(String(value));
        return Boolean(result);
    } catch {
        return false;
    }
};

export const parserHelper = {
    stringToBoolean,
};

