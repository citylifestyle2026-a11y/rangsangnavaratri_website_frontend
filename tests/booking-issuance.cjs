const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawn } = require("node:child_process");
const { createRequire } = require("node:module");
const req = createRequire(path.resolve(__dirname, "../../rangsangnavaratri_website_backend/package.json"));
const mongoose = req("mongoose");
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "issuance-test-"));
  const net = require("node:net");
  const probe = net.createServer();
  await new Promise(resolve => probe.listen(0,"127.0.0.1",resolve));
  const port = probe.address().port;
  await new Promise(resolve => probe.close(resolve));
  const mongo = spawn(process.env.MONGOD_BINARY || "mongod", ["--dbpath",dir,"--port",String(port),"--bind_ip","127.0.0.1","--replSet","issuanceTest","--logpath",path.join(dir,"mongo.log")],{windowsHide:true,stdio:"ignore"});
  const ended = new Promise(resolve => { mongo.once("error",resolve); mongo.once("exit",resolve); });
  let server;
  try {
    const uri = "mongodb://127.0.0.1:"+port;
    const client = new mongoose.mongo.MongoClient(uri+"/?directConnection=true",{serverSelectionTimeoutMS:15000});
    await client.connect();
    try { await client.db("admin").command({replSetInitiate:{_id:"issuanceTest",members:[{_id:0,host:"127.0.0.1:"+port}]}}); } finally { await client.close(); }
    await mongoose.connect(uri+"/test?replicaSet=issuanceTest");
    process.env.JWT_SECRET = "local-test-only";
    const app = req("express")();
    server = app.listen(0,"127.0.0.1"); await new Promise(resolve => server.once("listening",resolve));
    process.env.PUBLIC_API_URL = "http://127.0.0.1:"+server.address().port;
    const storage=req("./config/uploadPaths"); storage.UPLOAD_ROOT=dir;
    app.use("/uploads",req("express").static(dir));
    req("./services/whatsapp.service").sendTemplateMessage=async()=>{};
    const requests=req("./services/customerBookingRequest.service"), customer=req("./services/customer.service");
    const model=name=>req("./models/"+name+".model");
    const E=model("event"), P=model("ticketType"), R=model("customerBookingRequest"), T=model("bookingTicket"), B=model("booking");
    await Promise.all(Object.values(mongoose.models).map(m=>m.init()));
    const future=new Date(Date.now()+86400000*5);
    const e=await E.create({title:"Fixture",description:"test",startDateTime:future,endDateTime:future,venueName:"Fixture",latitude:"0",longitude:"0",address:"Fixture",termsConditions:"Fixture"});
    const p=await P.create({eventId:e.id,ticketName:"Pass",allowDayCount:1,allowDates:[future],amount:120,availableCount:20,description:"Fixture"});
    for(const legacy of [false,true]){
      const c={_id:new mongoose.Types.ObjectId(),mobile:legacy?"9000000002":"9000000001",name:"Fixture"};
      const r=await R.create({customerId:c._id,requestKey:c.mobile,bookingReference:"ref-"+c.mobile,eventId:e.id,eventName:e.title,passId:p.id,passName:p.ticketName,pricePerPass:100,quantity:2,totalAmount:200,customerName:c.name,whatsappNumber:"91"+c.mobile,bookingStatus:legacy?"Approved":"Pending"});
      if(legacy) await requests.listCustomerBookingRequests(c._id);
      else await requests.updateBookingRequestStatus(r.id,"Approved",null);
      const b=await B.findOne({bookingRequestId:r.id}); assert.ok(b); assert.equal(String(b.customerId),String(c._id));
      const ts=await T.find({bookingId:b.id}); assert.equal(ts.length,2); assert.ok(ts.every(t=>req("jsonwebtoken").verify(t.qrToken,process.env.JWT_SECRET).ticketNumber===t.ticketNumber));
      await requests.updateBookingRequestStatus(r.id,"Approved",null);
      assert.equal(await T.countDocuments({bookingId:b.id}),2);
      const {data}=await customer.listTickets(c,{bookingStatus:"Approved"}); assert.equal(data.length,2); assert.ok(data.every(t=>t.actionsEligible && t.bookingReference===r.bookingReference));
      const pdf=await customer.downloadTicketPdf(ts[0].id,c); assert.equal(pdf.buffer.subarray(0,5).toString(),"%PDF-");
      await customer.transferTicket(ts[0].id,c,{mobileNumber:"9000000003",name:"Recipient"});
      await customer.cancelTicket(ts[1].id,c,{reason:"Plans changed"}); assert.equal((await T.findById(ts[1].id)).status,"Cancelled");
      const documents = await requests.getCustomerDocuments(r.id);
      assert.equal(documents.quantity, 2);
      assert.equal(documents.remainingQuantity, 1);
      assert.equal(documents.people.length, 1);
      assert.equal(documents.cancelledPeople.length, 1);
      assert.equal(documents.cancelledPeople[0].ticketNumber, ts[1].ticketNumber);
      assert.equal(documents.cancelledPeople[0].cancellationReason, "Plans changed");
      const adminRows = await requests.listBookingRequests({ limit: "all" });
      const adminRow = adminRows.bookings.find(item => String(item._id) === String(r._id));
      assert.equal(adminRow.cancelledPasses.length, 1);

      console.log("Passed approval, ownership, repeat approval, QR, transfer, cancellation and PDF for "+(legacy?"legacy":"new")+" request");
    }
    assert.equal((await P.findById(p.id)).availableCount,16);
    const manual=await req("./services/booking.service").createBooking({eventId:e.id,ticketTypeId:p.id,quantity:1,amount:120,name:"Manual",mobileNumber:"9000000004"},null); assert.equal(manual.totalTickets,1);
    assert.equal(manual.booking.bookingSource, "manual");
    req("./models/admin.model");
    const query = { eventId: e.id, bookingSource: "manual", limit: 50 };
    let manualList = await req("./services/booking.service").getAllBookings(query);
    assert.deepEqual(manualList.rows.map(row => String(row._id)), [String(manual.booking._id)]);
    assert.equal(manualList.pagination.total, 1);
    assert.equal((await req("./services/booking.service").getAllBookings({ ...query, search: "Manual" })).pagination.total, 1);
    assert.equal((await req("./services/booking.service").getAllBookings({ ...query, search: "Fixture" })).pagination.total, 0);
    await B.updateOne({ _id: manual.booking._id }, { $unset: { bookingSource: 1 } });
    assert.equal((await req("./services/booking.service").getAllBookings(query)).pagination.total, 0);
    await B.updateOne({ _id: manual.booking._id }, { $set: { bookingSource: "manual" } });
    console.log("Passed source separation, manual count, search and unknown legacy exclusion");
    console.log("Passed inventory and manual booking checks");
    await require("./booking-homepage.cjs")({req,app,event:e,pass:p,dir});
  } finally { if(server) server.close(); await mongoose.disconnect(); mongo.kill(); await ended; fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200}); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});

