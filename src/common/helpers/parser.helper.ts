const stringToBoolean = (value: string | boolean | undefined | null): boolean => {
    if (value === true || value === 'true' || value === '1') return true;
    if (value === false || value === 'false' || value === '0' || value == null) return false;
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
