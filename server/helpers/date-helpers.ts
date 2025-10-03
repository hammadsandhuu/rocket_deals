export const isMoreThanAMonthAgo = (date: Date) => {
  const inputDate = new Date(date);
  const now = new Date();

  // Create a date for one month ago.
  // Note: This accounts for varying month lengths.
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(now.getMonth() - 1);

  return inputDate < oneMonthAgo;
};
