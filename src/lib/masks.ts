export const cpfMask = (value: string): string => {
  return value
    .replace(/\D/g, "")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})/, "$1-$2")
    .replace(/(-\d{2})\d+?$/, "$1");
};

export const phoneMask = (value: string): string => {
  return value
    .replace(/\D/g, "")
    .replace(/(\d{2})(\d)/, "($1) $2")
    .replace(/(\d{1})(\d{4})(\d)/, "$1 $2-$3")
    .replace(/(-\d{4})\d+?$/, "$1");
};

export const cepMask = (value: string): string => {
  return value
    .replace(/\D/g, "")
    .replace(/(\d{5})(\d)/, "$1-$2")
    .replace(/(-\d{3})\d+?$/, "$1");
};

export const dateMask = (value: string): string => {
  return value
    .replace(/\D/g, "")
    .replace(/(\d{2})(\d)/, "$1/$2")
    .replace(/(\d{2})(\d)/, "$1/$2")
    .replace(/(\d{4})\d+?$/, "$1");
};

// Converte DD/MM/AAAA para YYYY-MM-DD (formato do banco)
export const dateToISO = (value: string): string => {
  const digits = value.replace(/\D/g, "");
  if (digits.length !== 8) return "";
  const day = digits.substring(0, 2);
  const month = digits.substring(2, 4);
  const year = digits.substring(4, 8);
  return `${year}-${month}-${day}`;
};

// Converte YYYY-MM-DD para DD/MM/AAAA (formato de exibição)
export const dateFromISO = (value: string): string => {
  if (!value || value.length !== 10) return "";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
};
