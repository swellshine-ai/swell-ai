require("dotenv").config();

const express = require("express");
const axios = require("axios");
const products = require("./products.json");
console.log(products);

const app = express();

app.use(express.json());

const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const activeUsers = new Set();

app.get("/", (req, res) => {
  res.send("Instagram AI Bot Running");
});

app.get("/webhook", (req, res) => {

  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {

    console.log("Webhook Verified");

    return res.status(200).send(challenge);

  }

  res.sendStatus(403);

});

app.post("/webhook", async (req, res) => {

  res.sendStatus(200);

  try {

    console.log("=================================");
    console.log("WEBHOOK RECEIVED");

    const messaging = req.body.entry?.[0]?.messaging?.[0];

    if (
      !messaging ||
      !messaging.message ||
      messaging.message.is_echo
    ) {

      console.log("Ignored non-message event");

      return;

    }

   let senderId = messaging.sender.id;

    const messageText = messaging.message.text || "";

    console.log("Sender ID:", senderId);
    console.log("Message:", messageText);

    if (activeUsers.has(senderId)) {

  console.log("Resetting stuck user");

  activeUsers.delete(senderId);

}    

    activeUsers.add(senderId);

    let replyText = "Please wait. Our team will reply soon.";

    const msg = messageText.toLowerCase();
      const matchedProduct = products.find(product =>

  product.keywords.some(keyword =>
    msg.includes(keyword.toLowerCase())
  )

);

if (matchedProduct) {

  replyText =
`${matchedProduct.name}

Price: ₹${matchedProduct.price}

Available Sizes:
${matchedProduct.sizes.join(", ")}`;

}

else if (
  msg.includes("price") ||
  msg.includes("rate") ||
  msg.includes("cost")
) {

  replyText = "Price ₹349";

}


    else if (
      msg.includes("cod") ||
      msg.includes("cash on delivery")
    ) {

      replyText = "Sorry. COD is not available for thrift products.";

    }

    else if (
      msg.includes("other design") ||
      msg.includes("more design") ||
      msg.includes("show more") ||
      msg.includes("other products")
    ) {

      replyText = "Yes we do have more products. Please check our profile.";

    }

    else if (
      msg.includes("i like this") ||
      msg.includes("want this") ||
      msg.includes("interested")
    ) {

      replyText = "Please tell us your size.";

    }

    else if (
      msg.includes("what size") ||
      msg.includes("available size") ||
      msg.includes("sizes")
    ) {

      replyText = "Available sizes: S-XL";

    }

    else if (
      msg === "s" ||
      msg === "m" ||
      msg === "l" ||
      msg === "xl" ||
      msg.includes("s size") ||
      msg.includes("m size") ||
      msg.includes("l size") ||
      msg.includes("xl size")
    ) {

      replyText = "Please wait. We will check availability and confirm.";

    }

    else if (
      msg.includes("book") ||
      msg.includes("order") ||
      msg.includes("buy")
    ) {

      replyText = `For booking please share:

Name
Address
Pin Code
Landmark
Mobile Number
Alternative Mobile Number`;

    }
        const randomDelay =
      Math.floor(Math.random() * 10000) + 10000;

    console.log(
      "Waiting before reply:",
      randomDelay / 1000,
      "seconds"
    );

    await delay(randomDelay);

    console.log("Sending reply...");

    const response = await axios.post(

      "https://graph.facebook.com/v25.0/me/messages",

      {
        recipient: {
          id: senderId
        },

        message: {
          text: replyText
        }
      },

      {
        headers: {
          Authorization:
            "Bearer " + process.env.PAGE_ACCESS_TOKEN,

          "Content-Type": "application/json"
        }
      }

    );

    console.log("Reply Sent");
    console.log(response.data);

    activeUsers.delete(senderId);

  } catch (error) {
    activeUsers.delete(senderId);

    console.log("=================================");
    console.log("ERROR");

    if (error.response) {

      console.log(error.response.data);

    } else {

      console.log(error.message);
      activeUsers.delete(senderId);

    }

  }

});

const PORT = 3000;

app.listen(PORT, () => {

  console.log("Server running on port " + PORT);

});