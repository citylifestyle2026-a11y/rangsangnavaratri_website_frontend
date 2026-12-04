import { configureStore } from "@reduxjs/toolkit";
import authReducer from './auth/authSlice';
import staffReducer from './staff/staffSlice';
import eventReducer from './event/eventSlice';
import ticketTypeReducer from "./ticketType/ticketTypeSlice";
import bookingReducer from '../redux/booking/bookingSlice';
import bookingTicketReducer from "../redux/bookingTicket/bookingTicketSlice";
import qrReducer from "../redux/qr/qrSlice";
import entryReportReducer from "../redux/entryReport/entryReportSlice";
import dashboardReducer from "./dashboard/dashboardSlice";
import adminReducer from "./admin/adminSlice";
import contactReducer from "./contact/contactSlice";
import contactEventHistoryReducer from "./contactEventHistory/contactEventHistorySlice";
import companyCategoryReducer from "./companyCategory/companyCategorySlice";
import expenseReducer from "./expense/expenseSlice";
import incomeReducer from "./income/incomeSlice";
import customerAuthReducer from "./customerAuth/customerAuthSlice";
// import editionReducer from "./edition/editionSlice";
export const store = configureStore({
    reducer: {
        auth: authReducer,
        staff: staffReducer,
        event: eventReducer,
        ticketType: ticketTypeReducer,
        booking: bookingReducer,
        bookingTicket: bookingTicketReducer,
        qr: qrReducer,  
        entryReport: entryReportReducer,
         dashboard: dashboardReducer, 
        admin: adminReducer,
        contact: contactReducer,
        contactEventHistory: contactEventHistoryReducer,
        companyCategory: companyCategoryReducer,
        expense: expenseReducer,
        income: incomeReducer,
        customerAuth: customerAuthReducer,
        // edition: editionReducer,
    }

})