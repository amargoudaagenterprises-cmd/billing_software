export function numberToWords(num: number): string {
  if (num === 0) return 'Zero';

  const a = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven',
    'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'
  ];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function convertChunk(n: number): string {
    if (n === 0) return '';
    if (n < 20) return a[n] + ' ';
    if (n < 100) return b[Math.floor(n / 10)] + ' ' + convertChunk(n % 10);
    return a[Math.floor(n / 100)] + ' Hundred ' + convertChunk(n % 100);
  }

  let word = '';
  const crorepati = Math.floor(num / 10000000);
  if (crorepati > 0) word += convertChunk(crorepati) + 'Crore ';
  
  num %= 10000000;
  const lakh = Math.floor(num / 100000);
  if (lakh > 0) word += convertChunk(lakh) + 'Lakh ';
  
  num %= 100000;
  const thousand = Math.floor(num / 1000);
  if (thousand > 0) word += convertChunk(thousand) + 'Thousand ';
  
  num %= 1000;
  word += convertChunk(Math.floor(num));

  return word.trim();
}