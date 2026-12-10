export function moneyFromDb(value) {
    if (value == null)
        return 0;
    return Number(value);
}
export function moneyToDb(value) {
    return value.toFixed(2);
}
