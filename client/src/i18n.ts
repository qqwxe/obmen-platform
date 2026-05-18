import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const resources = {
  ru: {
    translation: {
      exchange: "Обмен",
      history: "История",
      admin: "Админ",
      heroTitle: "Минималистичный обменник в темно-желтом стиле",
      heroText: "3D-фон, живой курс Rapira, поддержка, история заказов и админка в одном интерфейсе.",
      createOrder: "Создать заявку",
      support: "Поддержка",
      register: "Регистрация",
      login: "Вход",
      logout: "Выйти",
      calculator: "Калькулятор",
      send: "Отдаете",
      receive: "Получаете",
      amount: "Сумма",
      details: "Реквизиты",
      contact: "Контакт",
      note: "Комментарий",
      submit: "Отправить",
      account: "Личный кабинет",
      savedDetails: "Сохраненные реквизиты",
      orderHistory: "История заявок",
      supportOnline: "Онлайн 24/7",
      noOrders: "Заявок пока нет"
    }
  },
  en: {
    translation: {
      exchange: "Exchange",
      history: "History",
      admin: "Admin",
      heroTitle: "Minimal exchange platform with a dark yellow style",
      heroText: "3D background, live Rapira rates, support, order history and admin tools in one UI.",
      createOrder: "Create order",
      support: "Support",
      register: "Register",
      login: "Login",
      logout: "Logout",
      calculator: "Calculator",
      send: "You send",
      receive: "You get",
      amount: "Amount",
      details: "Payment details",
      contact: "Contact",
      note: "Comment",
      submit: "Submit",
      account: "Account",
      savedDetails: "Saved details",
      orderHistory: "Order history",
      supportOnline: "Online 24/7",
      noOrders: "No orders yet"
    }
  }
};

i18n.use(initReactI18next).init({
  resources,
  lng: "ru",
  fallbackLng: "ru",
  interpolation: {
    escapeValue: false
  }
});

export default i18n;
