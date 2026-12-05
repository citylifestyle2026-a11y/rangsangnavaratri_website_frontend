export default function BookingDetailsCard({ booking, remainingQuantity }) {
  const unitPrice = booking.ticketTypeId?.amount ?? 0;
  const totalPay = booking.amount ?? 0;
  const discountNote = booking.discount && booking.discount > 0
    ? `Discount: Rs. ${booking.discount}`
    : "No Discount";
  return (
<div className="bookingView-detailsCard">
              <h2 className="bookingView-detailsTitle">Details</h2>

              <div className="bookingView-detailsList">
                {booking.customerBookingReference && <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Booking ID</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{booking.customerBookingReference}</span>
                </div>}
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Name</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{booking.name || "-"}</span>
                </div>
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Mobile No.</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{booking.mobileNumber || "-"}</span>
                </div>
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Email</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{booking.email || "-"}</span>
                </div>
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Event Name</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{booking.eventId?.title || "-"}</span>
                </div>
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Ticket Type</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{booking.ticketTypeId?.ticketName || "-"}</span>
                </div>
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">QTY</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{remainingQuantity ?? booking.quantity ?? "-"}{remainingQuantity != null && remainingQuantity !== booking.quantity && ` (${booking.quantity} originally booked)`}</span>
                </div>
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Discount</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">
                    {booking.discount ? `Rs. ${booking.discount}` : "-"}
                  </span>
                </div>
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Price</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{`Rs. ${unitPrice}`}</span>
                </div>
                <div className="bookingView-detailsRow">
                  <span className="bookingView-detailsLabel">Remark</span>
                  <span className="bookingView-detailsColon">:</span>
                  <span className="bookingView-detailsValue">{booking.remark || "-"}</span>
                </div>
              </div>

              <div className="bookingView-totalPayRow">
                <div className="bookingView-totalPayLeft">
                  <span className="bookingView-totalPayLabel">Total Pay</span>
                  <span className="bookingView-totalPaySub">
                    ({booking.quantity ?? 0} x Rs.{unitPrice})
                  </span>
                  <span className="bookingView-discountNote">
                    {discountNote}
                  </span>
                </div>
                <span className="bookingView-totalPayValue">{`Rs. ${totalPay}`}</span>
              </div>
            </div>
  );
}
